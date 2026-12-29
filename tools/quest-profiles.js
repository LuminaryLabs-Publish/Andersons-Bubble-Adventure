// Device and packaging declarations consumed by Nexus Engine's Build domain.
export const questDeviceProfiles = Object.freeze([
  {
    id: "quest-2",
    target: "android-xr",
    architecture: "arm64-v8a",
    deviceModels: ["Quest 2"],
    requiredCapabilities: ["openxr", "opengles3", "android-arm64"],
    optionalCapabilities: { "hand-tracking": "controller-input" },
    packaging: { format: "apk", minSdk: 29, supportedDevices: ["quest2"] },
  },
  {
    id: "quest-3",
    target: "android-xr",
    architecture: "arm64-v8a",
    deviceModels: ["Quest 3"],
    requiredCapabilities: ["openxr", "opengles3", "android-arm64"],
    optionalCapabilities: { "hand-tracking": "controller-input" },
    packaging: { format: "apk", minSdk: 29, supportedDevices: ["quest3"] },
  },
]);
export const questDeviceProfileIds = Object.freeze(["quest-2", "quest-3"]);
