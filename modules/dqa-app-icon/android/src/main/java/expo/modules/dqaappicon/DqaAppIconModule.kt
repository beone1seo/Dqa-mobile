package expo.modules.dqaappicon

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DqaAppIconModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun aliasOf(icon: String): ComponentName {
    val suffix = icon.replaceFirstChar { it.uppercaseChar() }
    return ComponentName(context.packageName, "${context.packageName}.MainActivity$suffix")
  }

  /** True when the alias is declared in this build's manifest. */
  private fun isDeclared(icon: String): Boolean = try {
    context.packageManager.getActivityInfo(aliasOf(icon), PackageManager.MATCH_DISABLED_COMPONENTS)
    true
  } catch (_: PackageManager.NameNotFoundException) {
    false
  }

  private fun isEnabled(icon: String): Boolean =
    when (context.packageManager.getComponentEnabledSetting(aliasOf(icon))) {
      PackageManager.COMPONENT_ENABLED_STATE_ENABLED -> true
      PackageManager.COMPONENT_ENABLED_STATE_DEFAULT -> icon == DEFAULT // as declared in the manifest
      else -> false
    }

  private fun currentIcon(): String = ICONS.firstOrNull { isEnabled(it) } ?: DEFAULT

  override fun definition() = ModuleDefinition {
    Name("DqaAppIcon")

    /** False on a build without the aliases (nothing is changed then). */
    Function("isSupported") { ICONS.all { isDeclared(it) } }

    /** The icon the launcher shows now: "default", "ramadan" or "eid". */
    Function("getIcon") { currentIcon() }

    Function("setIcon") { icon: String ->
      if (icon !in ICONS || !ICONS.all { isDeclared(it) }) return@Function false
      if (currentIcon() == icon) return@Function false
      val pm = context.packageManager
      pm.setComponentEnabledSetting(aliasOf(icon), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
      for (other in ICONS) {
        if (other != icon) {
          pm.setComponentEnabledSetting(aliasOf(other), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
        }
      }
      true
    }
  }

  companion object {
    const val DEFAULT = "default"
    val ICONS = listOf(DEFAULT, "ramadan", "eid")
  }
}
