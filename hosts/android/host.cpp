#define XR_USE_PLATFORM_ANDROID
#define XR_USE_GRAPHICS_API_OPENGL_ES
#include "xr_linear.h"
#include <EGL/egl.h>
#include <GLES3/gl3.h>
#include <android/log.h>
#include <android_native_app_glue.h>
#include <cmath>
#include <cstring>
#include <jni.h>
#include <openxr/openxr.h>
#include <openxr/openxr_platform.h>
#include <stdexcept>
#include <string>
#include <vector>
#define LOG(...) __android_log_print(ANDROID_LOG_INFO, "SkyLagoon", __VA_ARGS__)
#include "sim.hpp"
#define XR(call)                                                               \
  do {                                                                         \
    XrResult r_ = (call);                                                      \
    if (XR_FAILED(r_)) {                                                       \
      LOG("%s failed %d", #call, r_);                                          \
      throw std::runtime_error(#call);                                         \
    }                                                                          \
  } while (0)
void require(bool b, const char *msg) {
  if (!b)
    throw std::runtime_error(msg);
}
const XrPosef identity = {{0, 0, 0, 1}, {0, 0, 0}};
const XrVector3f one = {1, 1, 1}, up = {0, 1, 0}, forward = {0, 0, -1};
struct Eye {
  XrSwapchain chain{};
  int w, h;
  GLuint depth = 0;
  std::vector<XrSwapchainImageOpenGLESKHR> images;
};
struct Host {
  android_app *app;
  EGLDisplay display = EGL_NO_DISPLAY;
  EGLContext context = EGL_NO_CONTEXT;
  EGLSurface surface = EGL_NO_SURFACE;
  EGLConfig config{};
  XrInstance instance{};
  XrSystemId system{};
  XrSession session{};
  XrSpace space{}, aim[2]{};
  XrPath hand[2]{};
  XrActionSet set{};
  XrAction stick{}, trigger{}, grip{}, primary{}, click{}, pose{}, thumb{};
  Eye eyes[2]{};
  bool running = false, focused = false, exit = false, placed = false,
       bd = false, ultra = false, wasR = false, wasL = false, wasProbe = false;
  XrPosef anchor = identity;
  float height = 0;
  GLuint program = 0, fb = 0, mesh = 0, instances = 0, vao = 0;
  GLint vpLoc, eyeLoc;
  std::vector<float> splash;
  int offsets[7], counts[7];
  Sim sim;
  std::vector<float> buffer;
  explicit Host(android_app *a) : app(a) {}
  std::string asset(const char *path) {
    auto a = AAssetManager_open(app->activity->assetManager, path,
                                AASSET_MODE_BUFFER);
    require(a, path);
    std::string out(AAsset_getLength(a), ' ');
    auto got = AAsset_read(a, out.data(), out.size());
    AAsset_close(a);
    require(got == int(out.size()), path);
    return out;
  }
  void initGL() {
    display = eglGetDisplay(EGL_DEFAULT_DISPLAY);
    require(eglInitialize(display, nullptr, nullptr), "eglInitialize");
    EGLint attr[] = {EGL_SURFACE_TYPE,
                     EGL_PBUFFER_BIT,
                     EGL_RENDERABLE_TYPE,
                     EGL_OPENGL_ES3_BIT,
                     EGL_RED_SIZE,
                     8,
                     EGL_GREEN_SIZE,
                     8,
                     EGL_BLUE_SIZE,
                     8,
                     EGL_ALPHA_SIZE,
                     8,
                     EGL_NONE},
           n;
    require(eglChooseConfig(display, attr, &config, 1, &n) && n, "EGL config");
    EGLint ca[] = {EGL_CONTEXT_CLIENT_VERSION, 3, EGL_NONE},
           pa[] = {EGL_WIDTH, 16, EGL_HEIGHT, 16, EGL_NONE};
    context = eglCreateContext(display, config, EGL_NO_CONTEXT, ca);
    surface = eglCreatePbufferSurface(display, config, pa);
    require(eglMakeCurrent(display, surface, surface, context),
            "eglMakeCurrent");
    program = glCreateProgram();
    for (int i = 0; i < 2; i++) {
      auto shader = glCreateShader(i ? GL_FRAGMENT_SHADER : GL_VERTEX_SHADER);
      auto code = asset(i ? "board.frag" : "board.vert");
      auto ptr = code.c_str();
      glShaderSource(shader, 1, &ptr, nullptr);
      glCompileShader(shader);
      GLint ok;
      glGetShaderiv(shader, GL_COMPILE_STATUS, &ok);
      if (!ok) {
        char msg[1024];
        glGetShaderInfoLog(shader, 1024, nullptr, msg);
        throw std::runtime_error(msg);
      }
      glAttachShader(program, shader);
      glDeleteShader(shader);
    }
    glLinkProgram(program);
    GLint ok;
    glGetProgramiv(program, GL_LINK_STATUS, &ok);
    require(ok, "shader link");
    glUseProgram(program);
    vpLoc = glGetUniformLocation(program, "vp");
    eyeLoc = glGetUniformLocation(program, "eye");
    glGenFramebuffers(1, &fb);
    glGenVertexArrays(1, &vao);
    glBindVertexArray(vao);
    auto data = asset("mesh.bin");
    size_t off = 4;
    for (int k = 0; k < 7; k++) {
      require(off + 4 <= data.size(), "mesh header");
      float count;
      memcpy(&count, data.data() + off, 4);
      counts[k] = int(count);
      offsets[k] = int(off += 4);
      off += 24 * counts[k];
    }
    require(off == data.size(), "mesh length");
    glGenBuffers(1, &mesh);
    glGenBuffers(1, &instances);
    glBindBuffer(GL_ARRAY_BUFFER, mesh);
    glBufferData(GL_ARRAY_BUFFER, data.size(), data.data(), GL_STATIC_DRAW);
    for (int i = 0; i < 6; i++) {
      glEnableVertexAttribArray(i);
      if (i >= 2)
        glVertexAttribDivisor(i, 1);
    }
    glEnable(GL_DEPTH_TEST);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
    require(glGetError() == GL_NO_ERROR, "initial GL state");
  }
  XrPath path(const std::string &str) {
    XrPath p;
    XR(xrStringToPath(instance, str.c_str(), &p));
    return p;
  }
  void bind(const char *profile) {
    std::vector<XrActionSuggestedBinding> b;
    for (int i = 0; i < 2; i++) {
      auto push = [&](XrAction a, const char *suffix) {
        b.push_back({a, path(std::string(i ? "/user/hand/right/input/"
                                           : "/user/hand/left/input/") +
                             suffix)});
      };
      push(stick, "thumbstick");
      push(thumb, "thumbstick/click");
      push(trigger, "trigger/value");
      push(grip, "squeeze/value");
      push(pose, "aim/pose");
      push(primary, i ? "a/click" : "x/click");
      push(click, i ? "b/click" : "y/click");
    }
    XrInteractionProfileSuggestedBinding info{
        XR_TYPE_INTERACTION_PROFILE_SUGGESTED_BINDING};
    info.interactionProfile = path(profile);
    info.countSuggestedBindings = b.size();
    info.suggestedBindings = b.data();
    auto r = xrSuggestInteractionProfileBindings(instance, &info);
    LOG("suggest %s %d", profile, r);
  }
  void actions() {
    hand[0] = path("/user/hand/left");
    hand[1] = path("/user/hand/right");
    XrActionSetCreateInfo ci{XR_TYPE_ACTION_SET_CREATE_INFO};
    strcpy(ci.actionSetName, "lagoon");
    strcpy(ci.localizedActionSetName, "Sky Lagoon");
    XR(xrCreateActionSet(instance, &ci, &set));
    auto make = [&](XrAction &out, XrActionType type, const char *name) {
      XrActionCreateInfo c{XR_TYPE_ACTION_CREATE_INFO};
      strcpy(c.actionName, name);
      strcpy(c.localizedActionName, name);
      c.actionType = type;
      c.countSubactionPaths = 2;
      c.subactionPaths = hand;
      XR(xrCreateAction(set, &c, &out));
    };
    make(stick, XR_ACTION_TYPE_VECTOR2F_INPUT, "move");
    make(thumb, XR_ACTION_TYPE_BOOLEAN_INPUT, "thumb");
    make(primary, XR_ACTION_TYPE_BOOLEAN_INPUT, "jump");
    make(click, XR_ACTION_TYPE_BOOLEAN_INPUT, "pop");
    make(trigger, XR_ACTION_TYPE_FLOAT_INPUT, "trigger");
    make(grip, XR_ACTION_TYPE_FLOAT_INPUT, "grip");
    make(pose, XR_ACTION_TYPE_POSE_INPUT, "aim");
    bind("/interaction_profiles/oculus/touch_controller");
    if (bd) {
      bind("/interaction_profiles/bytedance/pico4_controller");
      bind("/interaction_profiles/bytedance/pico_neo3_controller");
    }
    if (ultra)
      bind("/interaction_profiles/bytedance/pico_ultra_controller_bd");
    XrSessionActionSetsAttachInfo attach{
        XR_TYPE_SESSION_ACTION_SETS_ATTACH_INFO};
    attach.countActionSets = 1;
    attach.actionSets = &set;
    XR(xrAttachSessionActionSets(session, &attach));
    for (int i = 0; i < 2; i++) {
      XrActionSpaceCreateInfo a{XR_TYPE_ACTION_SPACE_CREATE_INFO};
      a.action = pose;
      a.subactionPath = hand[i];
      a.poseInActionSpace = identity;
      XR(xrCreateActionSpace(session, &a, &aim[i]));
    }
  }
  void init() {
    auto activity = app->activity;
    PFN_xrInitializeLoaderKHR initLoader = nullptr;
    XR(xrGetInstanceProcAddr(XR_NULL_HANDLE, "xrInitializeLoaderKHR",
                             (PFN_xrVoidFunction *)&initLoader));
    XrLoaderInitInfoAndroidKHR l{XR_TYPE_LOADER_INIT_INFO_ANDROID_KHR};
    l.applicationVM = activity->vm;
    l.applicationContext = activity->clazz;
    XR(initLoader((XrLoaderInitInfoBaseHeaderKHR *)&l));
    uint32_t n = 0;
    XR(xrEnumerateInstanceExtensionProperties(nullptr, 0, &n, nullptr));
    std::vector<XrExtensionProperties> ext(n, {XR_TYPE_EXTENSION_PROPERTIES});
    XR(xrEnumerateInstanceExtensionProperties(nullptr, n, &n, ext.data()));
    std::vector<const char *> names = {
        XR_KHR_OPENGL_ES_ENABLE_EXTENSION_NAME,
        XR_KHR_ANDROID_CREATE_INSTANCE_EXTENSION_NAME};
    for (auto &e : ext) {
      if (!strcmp(e.extensionName,
                  XR_BD_CONTROLLER_INTERACTION_EXTENSION_NAME)) {
        bd = true;
        names.push_back(e.extensionName);
      }
      if (!strcmp(e.extensionName,
                  XR_BD_ULTRA_CONTROLLER_INTERACTION_EXTENSION_NAME)) {
        ultra = true;
        names.push_back(e.extensionName);
      }
    }
    XrInstanceCreateInfoAndroidKHR android{
        XR_TYPE_INSTANCE_CREATE_INFO_ANDROID_KHR};
    android.applicationVM = activity->vm;
    android.applicationActivity = activity->clazz;
    XrInstanceCreateInfo ci{XR_TYPE_INSTANCE_CREATE_INFO};
    ci.next = &android;
    strcpy(ci.applicationInfo.applicationName, "Sky Lagoon");
    strcpy(ci.applicationInfo.engineName, "NexusEngine");
    ci.applicationInfo.apiVersion = XR_MAKE_VERSION(1, 0, 0);
    ci.enabledExtensionCount = names.size();
    ci.enabledExtensionNames = names.data();
    XR(xrCreateInstance(&ci, &instance));
    XrSystemGetInfo sys{XR_TYPE_SYSTEM_GET_INFO};
    sys.formFactor = XR_FORM_FACTOR_HEAD_MOUNTED_DISPLAY;
    XR(xrGetSystem(instance, &sys, &system));
    PFN_xrGetOpenGLESGraphicsRequirementsKHR get = nullptr;
    XR(xrGetInstanceProcAddr(instance, "xrGetOpenGLESGraphicsRequirementsKHR",
                             (PFN_xrVoidFunction *)&get));
    XrGraphicsRequirementsOpenGLESKHR req{
        XR_TYPE_GRAPHICS_REQUIREMENTS_OPENGL_ES_KHR};
    XR(get(instance, system, &req));
    initGL();
    XrGraphicsBindingOpenGLESAndroidKHR gl{
        XR_TYPE_GRAPHICS_BINDING_OPENGL_ES_ANDROID_KHR};
    gl.display = display;
    gl.config = config;
    gl.context = context;
    XrSessionCreateInfo sci{XR_TYPE_SESSION_CREATE_INFO};
    sci.next = &gl;
    sci.systemId = system;
    XR(xrCreateSession(instance, &sci, &session));
    XrReferenceSpaceCreateInfo rs{XR_TYPE_REFERENCE_SPACE_CREATE_INFO};
    rs.referenceSpaceType = XR_REFERENCE_SPACE_TYPE_LOCAL;
    rs.poseInReferenceSpace = identity;
    XR(xrCreateReferenceSpace(session, &rs, &space));
    actions();
    XrViewConfigurationView configs[2] = {{XR_TYPE_VIEW_CONFIGURATION_VIEW},
                                          {XR_TYPE_VIEW_CONFIGURATION_VIEW}};
    XR(xrEnumerateViewConfigurationViews(
        instance, system, XR_VIEW_CONFIGURATION_TYPE_PRIMARY_STEREO, 2, &n,
        configs));
    require(n == 2, "stereo required");
    XR(xrEnumerateSwapchainFormats(session, 0, &n, nullptr));
    std::vector<int64_t> formats(n);
    XR(xrEnumerateSwapchainFormats(session, n, &n, formats.data()));
    auto has = [&](int f) {
      return std::find(formats.begin(), formats.end(), f) != formats.end();
    };
    require(has(GL_RGBA8) || has(GL_SRGB8_ALPHA8), "No RGBA swapchain");
    for (int i = 0; i < 2; i++) {
      auto &e = eyes[i];
      auto &c = configs[i];
      XrSwapchainCreateInfo sc{XR_TYPE_SWAPCHAIN_CREATE_INFO};
      sc.usageFlags = XR_SWAPCHAIN_USAGE_COLOR_ATTACHMENT_BIT |
                      XR_SWAPCHAIN_USAGE_SAMPLED_BIT;
      sc.format = has(GL_RGBA8) ? GL_RGBA8 : GL_SRGB8_ALPHA8;
      sc.sampleCount = sc.faceCount = sc.arraySize = sc.mipCount = 1;
      sc.width = e.w = c.recommendedImageRectWidth;
      sc.height = e.h = c.recommendedImageRectHeight;
      XR(xrCreateSwapchain(session, &sc, &e.chain));
      XR(xrEnumerateSwapchainImages(e.chain, 0, &n, nullptr));
      e.images.resize(n, {XR_TYPE_SWAPCHAIN_IMAGE_OPENGL_ES_KHR});
      XR(xrEnumerateSwapchainImages(
          e.chain, n, &n, (XrSwapchainImageBaseHeader *)e.images.data()));
      glGenRenderbuffers(1, &e.depth);
      glBindRenderbuffer(GL_RENDERBUFFER, e.depth);
      glRenderbufferStorage(GL_RENDERBUFFER, GL_DEPTH_COMPONENT24, e.w, e.h);
    }
    auto startup = asset("start.bin");
    splash.resize(startup.size() / 4);
    memcpy(splash.data(), startup.data(), splash.size() * 4);
    LOG("Sky Lagoon %s", asset("profile.txt").c_str());
    sim.start(asset("game.js"),std::string(app->activity->internalDataPath)+"/lagoon-v1.json");
  }
  void center(XrView *views) {
    XrVector3f dir;
    XrQuaternionf_RotateVector3f(&dir, &views[0].pose.orientation, &forward);
    XrQuaternionf_CreateFromAxisAngle(&anchor.orientation, &up,
                                      atan2f(-dir.x, -dir.z));
    XrVector3f v = {0, 0, -2}, offset;
    XrQuaternionf_RotateVector3f(&offset, &anchor.orientation, &v);
    auto a = views[0].pose.position, b = views[1].pose.position;
    anchor.position = {(a.x + b.x) / 2 + offset.x, (a.y + b.y) / 2 + height,
                       (a.z + b.z) / 2 + offset.z};
    placed = true;
  }
  Input input(XrTime time, XrView *views) {
    Input out;
    if (!focused)
      return out;
    XrActiveActionSet active{set, XR_NULL_PATH};
    XrActionsSyncInfo sync{XR_TYPE_ACTIONS_SYNC_INFO};
    sync.countActiveActionSets = 1;
    sync.activeActionSets = &active;
    if (xrSyncActions(session, &sync) != XR_SUCCESS)
      return out;
    out.focused = true;
    bool down[2] = {};
    for (int i = 0; i < 2; i++) {
      XrActionStateGetInfo gi{XR_TYPE_ACTION_STATE_GET_INFO};
      gi.subactionPath = hand[i];
      auto button = [&](XrAction a) {
        gi.action = a;
        XrActionStateBoolean b{XR_TYPE_ACTION_STATE_BOOLEAN};
        return XR_SUCCEEDED(xrGetActionStateBoolean(session, &gi, &b)) &&
               b.isActive && b.currentState;
      };
      auto analog = [&](XrAction a) {
        gi.action = a;
        XrActionStateFloat v{XR_TYPE_ACTION_STATE_FLOAT};
        return XR_SUCCEEDED(xrGetActionStateFloat(session, &gi, &v)) &&
                       v.isActive
                   ? v.currentState
                   : 0.f;
      };
      gi.action = stick;
      XrActionStateVector2f st{XR_TYPE_ACTION_STATE_VECTOR2F};
      if (XR_SUCCEEDED(xrGetActionStateVector2f(session, &gi, &st)) &&
          st.isActive) {
        if (fabsf(st.currentState.x) > fabsf(out.x))
          out.x = st.currentState.x;
        if (i == 0 && fabsf(st.currentState.y) > .45) {
          float h = std::clamp(height + .006f * st.currentState.y, -.6f, .6f);
          anchor.position.y += h - height;
          height = h;
        }
      }
      down[i] = button(thumb);
      out.press = std::max({out.press, analog(grip), analog(trigger),
                            button(primary) ? 1.f : 0.f});
      bool fire = button(click);
      gi.action = pose;
      XrActionStatePose ps{XR_TYPE_ACTION_STATE_POSE};
      XrSpaceLocation loc{XR_TYPE_SPACE_LOCATION};
      constexpr auto mask = XR_SPACE_LOCATION_POSITION_VALID_BIT |
                            XR_SPACE_LOCATION_ORIENTATION_VALID_BIT |
                            XR_SPACE_LOCATION_POSITION_TRACKED_BIT |
                            XR_SPACE_LOCATION_ORIENTATION_TRACKED_BIT;
      if (XR_SUCCEEDED(xrGetActionStatePose(session, &gi, &ps)) &&
          ps.isActive &&
          XR_SUCCEEDED(xrLocateSpace(aim[i], space, time, &loc)) &&
          (loc.locationFlags & mask) == mask && (!out.fire || fire)) {
        XrPosef inv, p;
        XrPosef_Invert(&inv, &anchor);
        XrPosef_Multiply(&p, &inv, &loc.pose);
        out.o = p.position;
        XrQuaternionf_RotateVector3f(&out.d, &p.orientation, &forward);
        out.valid = true;
        out.fire = fire;
      }
    }
    bool test = down[0] && down[1];
    out.probe = test && !wasProbe;
    out.reset = !test && down[1] && !wasR;
    if (!test && down[0] && !wasL)
      center(views);
    wasL = down[0];
    wasR = down[1];
    wasProbe = test;
    return out;
  }
  void draw(Eye &e, XrView &view, XrCompositionLayerProjectionView &result) {
    XrSwapchainImageAcquireInfo ac{XR_TYPE_SWAPCHAIN_IMAGE_ACQUIRE_INFO};
    uint32_t idx;
    XR(xrAcquireSwapchainImage(e.chain, &ac, &idx));
    XrSwapchainImageWaitInfo wait{XR_TYPE_SWAPCHAIN_IMAGE_WAIT_INFO};
    wait.timeout = XR_INFINITE_DURATION;
    XR(xrWaitSwapchainImage(e.chain, &wait));
    glBindFramebuffer(GL_FRAMEBUFFER, fb);
    glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D,
                           e.images[idx].image, 0);
    glFramebufferRenderbuffer(GL_FRAMEBUFFER, GL_DEPTH_ATTACHMENT,
                              GL_RENDERBUFFER, e.depth);
    require(glCheckFramebufferStatus(GL_FRAMEBUFFER) == GL_FRAMEBUFFER_COMPLETE,
            "FBO");
    glViewport(0, 0, e.w, e.h);
    glClearColor(.3, .3, .85, 1);
    glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);
    XrPosef inv, relative, local;
    XrPosef_Invert(&inv, &view.pose);
    XrPosef_Multiply(&relative, &inv, &anchor);
    XrPosef_Invert(&local, &relative);
    XrVector3f scale = {.094f, .094f, .094f};
    XrMatrix4x4f model, projection, mvp;
    XrMatrix4x4f_CreateTranslationRotationScale(&model, &relative.position,
                                                &relative.orientation, &scale);
    XrMatrix4x4f_CreateProjectionFov(&projection, GRAPHICS_OPENGL_ES, view.fov,
                                     .04f, 35);
    XrMatrix4x4f_Multiply(&mvp, &projection, &model);
    glUniformMatrix4fv(vpLoc, 1, false, mvp.m);
    auto p = local.position;
    glUniform3f(eyeLoc, p.x / scale.x, p.y / scale.y, p.z / scale.z);
    intptr_t off = 56;
    for (int i = 0; i < 14 && !buffer.empty(); i++) {
      if (i == 7) {
        glDepthMask(false);
        glEnable(GL_BLEND);
      }
      int n = buffer[i], k = i % 7;
      if (!n)
        continue;
      glBindBuffer(GL_ARRAY_BUFFER, mesh);
      for (int j = 0; j < 2; j++)
        glVertexAttribPointer(j, 3, GL_FLOAT, false, 24,
                              (void *)(intptr_t)(offsets[k] + j * 12));
      glBindBuffer(GL_ARRAY_BUFFER, instances);
      for (int j = 0; j < 4; j++)
        glVertexAttribPointer(j + 2, 3, GL_FLOAT, false, 48,
                              (void *)(off + j * 12));
      glDrawArraysInstanced(GL_TRIANGLES, 0, counts[k], n);
      off += n * 48;
    }
    glDepthMask(true);
    glDisable(GL_BLEND);
    glBindFramebuffer(GL_FRAMEBUFFER, 0);
    glFlush();
    XrSwapchainImageReleaseInfo release{XR_TYPE_SWAPCHAIN_IMAGE_RELEASE_INFO};
    XR(xrReleaseSwapchainImage(e.chain, &release));
    result.pose = view.pose;
    result.fov = view.fov;
    result.subImage.swapchain = e.chain;
    result.subImage.imageRect.extent = {e.w, e.h};
  }
  void frame() {
    XrFrameWaitInfo wait{XR_TYPE_FRAME_WAIT_INFO};
    XrFrameState state{XR_TYPE_FRAME_STATE};
    XR(xrWaitFrame(session, &wait, &state));
    XrFrameBeginInfo begin{XR_TYPE_FRAME_BEGIN_INFO};
    XR(xrBeginFrame(session, &begin));
    XrCompositionLayerProjectionView views[2] = {
        {XR_TYPE_COMPOSITION_LAYER_PROJECTION_VIEW},
        {XR_TYPE_COMPOSITION_LAYER_PROJECTION_VIEW}};
    XrCompositionLayerProjection layer{XR_TYPE_COMPOSITION_LAYER_PROJECTION};
    layer.space = space;
    layer.views = views;
    layer.viewCount = 2;
    XrFrameEndInfo end{XR_TYPE_FRAME_END_INFO};
    end.displayTime = state.predictedDisplayTime;
    end.environmentBlendMode = XR_ENVIRONMENT_BLEND_MODE_OPAQUE;
    auto base = (const XrCompositionLayerBaseHeader *)&layer;
    if (state.shouldRender) {
      XrViewLocateInfo li{XR_TYPE_VIEW_LOCATE_INFO};
      li.space = space;
      li.displayTime = end.displayTime;
      li.viewConfigurationType = XR_VIEW_CONFIGURATION_TYPE_PRIMARY_STEREO;
      XrViewState vs{XR_TYPE_VIEW_STATE};
      XrView v[2] = {{XR_TYPE_VIEW}, {XR_TYPE_VIEW}};
      uint32_t n;
      XR(xrLocateViews(session, &li, &vs, 2, &n, v));
      const auto valid = XR_VIEW_STATE_ORIENTATION_VALID_BIT |
                         XR_VIEW_STATE_POSITION_VALID_BIT;
      if (n == 2 && (vs.viewStateFlags & valid) == valid) {
        if (!placed)
          center(v);
        sim.publish(input(end.displayTime, v), buffer);
        if (buffer.empty())
          buffer = splash;
        glBindBuffer(GL_ARRAY_BUFFER, instances);
        glBufferData(GL_ARRAY_BUFFER, buffer.size() * 4, buffer.data(),
                     GL_STREAM_DRAW);
        for (int i = 0; i < 2; i++)
          draw(eyes[i], v[i], views[i]);
        end.layers = &base;
        end.layerCount = 1;
      }
    }
    if (!end.layerCount)
      sim.publish({}, buffer);
    XR(xrEndFrame(session, &end));
  }
  void run() {
    init();
    while (!app->destroyRequested && !exit && !sim.failed) {
      android_poll_source *source = nullptr;
      int events;
      if (ALooper_pollOnce(running ? 0 : 25, nullptr, &events,
                           (void **)&source) >= 0 &&
          source)
        source->process(app, source);
      if (app->destroyRequested)
        break;
      for (;;) {
        XrEventDataBuffer ev{XR_TYPE_EVENT_DATA_BUFFER};
        if (xrPollEvent(instance, &ev) != XR_SUCCESS)
          break;
        if (ev.type == XR_TYPE_EVENT_DATA_INSTANCE_LOSS_PENDING) {
          exit = true;
          break;
        }
        if (ev.type == XR_TYPE_EVENT_DATA_REFERENCE_SPACE_CHANGE_PENDING)
          placed = false;
        if (ev.type == XR_TYPE_EVENT_DATA_INTERACTION_PROFILE_CHANGED) {
          for (auto h : hand) {
            XrInteractionProfileState profile{
                XR_TYPE_INTERACTION_PROFILE_STATE};
            if (XR_SUCCEEDED(
                    xrGetCurrentInteractionProfile(session, h, &profile)) &&
                profile.interactionProfile) {
              char path[XR_MAX_PATH_LENGTH];
              uint32_t n;
              if (XR_SUCCEEDED(xrPathToString(instance,
                                              profile.interactionProfile,
                                              sizeof(path), &n, path)))
                LOG("profile %s", path);
            }
          }
        }
        if (ev.type != XR_TYPE_EVENT_DATA_SESSION_STATE_CHANGED)
          continue;
        auto state = ((XrEventDataSessionStateChanged *)&ev)->state;
        LOG("session %d", state);
        focused = state == XR_SESSION_STATE_FOCUSED;
        if (!focused) {
          sim.publish({}, buffer);
          wasR = wasL = wasProbe = false;
        }
        if (state == XR_SESSION_STATE_READY) {
          XrSessionBeginInfo b{XR_TYPE_SESSION_BEGIN_INFO};
          b.primaryViewConfigurationType =
              XR_VIEW_CONFIGURATION_TYPE_PRIMARY_STEREO;
          XR(xrBeginSession(session, &b));
          running = true;
          placed = false;
        }
        if (state == XR_SESSION_STATE_STOPPING) {
          running = false;
          XR(xrEndSession(session));
        }
        if (state == XR_SESSION_STATE_EXITING ||
            state == XR_SESSION_STATE_LOSS_PENDING)
          exit = true;
      }
      if (running && !exit)
        frame();
    }
  }
  ~Host() {
    sim.stop = true;
    for (auto a : aim)
      if (a)
        xrDestroySpace(a);
    if (space)
      xrDestroySpace(space);
    for (auto &e : eyes)
      if (e.chain)
        xrDestroySwapchain(e.chain);
    if (session)
      xrDestroySession(session);
    if (set)
      xrDestroyActionSet(set);
    if (instance)
      xrDestroyInstance(instance);
    if (display != EGL_NO_DISPLAY) {
      eglMakeCurrent(display, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
      if (context)
        eglDestroyContext(display, context);
      if (surface)
        eglDestroySurface(display, surface);
      eglTerminate(display);
    }
  }
};
extern "C" void android_main(android_app *app) {
  JNIEnv *env = nullptr;
  auto vm = app->activity->vm;
  vm->AttachCurrentThread(&env, nullptr);
  try {
    Host host(app);
    host.run();
  } catch (const std::exception &e) {
    LOG("Startup or frame failure %s", e.what());
  }
  if (!app->destroyRequested)
    ANativeActivity_finish(app->activity);
  while (!app->destroyRequested) {
    android_poll_source *source = nullptr;
    int events;
    if (ALooper_pollOnce(50, nullptr, &events, (void **)&source) >= 0 && source)
      source->process(app, source);
  }
  vm->DetachCurrentThread();
}
