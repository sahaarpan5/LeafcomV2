/**
 * Compatibility shim for @telnyx/react-voice-commons-sdk@1.1.1 + @telnyx/react-native-voice-sdk@1.2.1.
 * SessionManager passes `sdkVersion` without `sdkName`, which triggers
 * "[TelnyxRTC] sdkName and sdkVersion must be provided together" in voice-sdk 1.2.1.
 */
const clientModule = require('@telnyx/react-native-voice-sdk/lib/client');

const OriginalTelnyxRTC = clientModule && clientModule.TelnyxRTC;

if (
  typeof OriginalTelnyxRTC === 'function' &&
  !OriginalTelnyxRTC.__telnyxSdkNamePatched
) {
  function PatchedTelnyxRTC(opts) {
    const normalizedOpts =
      opts && opts.sdkVersion && !opts.sdkName
        ? { ...opts, sdkName: 'webrtc-react-native-commons' }
        : opts;
    return new OriginalTelnyxRTC(normalizedOpts);
  }

  PatchedTelnyxRTC.prototype = OriginalTelnyxRTC.prototype;
  Object.setPrototypeOf(PatchedTelnyxRTC, OriginalTelnyxRTC);
  PatchedTelnyxRTC.__telnyxSdkNamePatched = true;
  clientModule.TelnyxRTC = PatchedTelnyxRTC;
}
