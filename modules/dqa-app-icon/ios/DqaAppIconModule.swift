import ExpoModulesCore
import UIKit

/**
 * iOS launcher icon: the primary icon ("default") or an alternate icon set compiled into the app
 * (AppIconRamadan, AppIconEid; added by plugins/with-seasonal-app-icons.js). Switched with Apple's
 * public setAlternateIconName API, which only works while the app is active and always shows the
 * system "You have changed the icon" alert.
 */
public class DqaAppIconModule: Module {
  private static let iconSets: [String: String] = [
    "ramadan": "AppIconRamadan",
    "eid": "AppIconEid",
  ]
  private static let defaultIcon = "default"

  private static func currentIcon() -> String {
    guard let name = UIApplication.shared.alternateIconName else { return defaultIcon }
    return iconSets.first(where: { $0.value == name })?.key ?? defaultIcon
  }

  public func definition() -> ModuleDefinition {
    Name("DqaAppIcon")

    /** True when the system supports alternate icons. */
    AsyncFunction("isSupported") { () -> Bool in
      UIApplication.shared.supportsAlternateIcons
    }.runOnQueue(.main)

    /** The icon shown now: "default", "ramadan" or "eid". */
    AsyncFunction("getIcon") { () -> String in
      Self.currentIcon()
    }.runOnQueue(.main)

    /** Resolves true when the icon changed, false when nothing had to change. */
    AsyncFunction("setIcon") { (icon: String, promise: Promise) in
      let app = UIApplication.shared
      guard icon == Self.defaultIcon || Self.iconSets[icon] != nil else {
        promise.reject("ERR_APP_ICON_UNKNOWN", "Unknown app icon: \(icon)")
        return
      }
      guard app.supportsAlternateIcons else {
        promise.resolve(false)
        return
      }
      if Self.currentIcon() == icon {
        promise.resolve(false)
        return
      }
      guard app.applicationState == .active else {
        promise.reject("ERR_APP_ICON_NOT_ACTIVE", "The app icon can only change while the app is active")
        return
      }
      app.setAlternateIconName(Self.iconSets[icon]) { error in
        if let error {
          promise.reject("ERR_APP_ICON_CHANGE", error.localizedDescription)
        } else {
          promise.resolve(true)
        }
      }
    }.runOnQueue(.main)
  }
}
