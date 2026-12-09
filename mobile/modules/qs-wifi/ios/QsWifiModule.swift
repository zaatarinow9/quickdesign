import ExpoModulesCore
import NetworkExtension

public class QsWifiModule: Module {
  public func definition() -> ModuleDefinition {
    Name("QsWifi")

    // Verbindet das iPhone mit dem Hotspot der Box (nur solange die App offen ist).
    AsyncFunction("join") { (ssid: String, pass: String, promise: Promise) in
      let conf = pass.isEmpty
        ? NEHotspotConfiguration(ssid: ssid)
        : NEHotspotConfiguration(ssid: ssid, passphrase: pass, isWEP: false)
      conf.joinOnce = true
      NEHotspotConfigurationManager.shared.apply(conf) { error in
        guard let e = error as NSError? else { promise.resolve(true); return }
        if e.domain == NEHotspotConfigurationErrorDomain {
          switch e.code {
          case NEHotspotConfigurationError.alreadyAssociated.rawValue:
            promise.resolve(true)
          case NEHotspotConfigurationError.userDenied.rawValue:
            promise.reject("E_DENIED", "denied")
          default:
            promise.reject("E_JOIN", e.localizedDescription)
          }
        } else {
          promise.reject("E_JOIN", e.localizedDescription)
        }
      }
    }

    Function("leave") { (ssid: String) in
      NEHotspotConfigurationManager.shared.removeConfiguration(forSSID: ssid)
    }
  }
}
