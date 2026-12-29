package com.kamalkavin96.backend.instabox.software;

import java.nio.charset.StandardCharsets;
import java.util.Set;

/** Fixed operation allowlist. Browser input is never a shell program. */
public final class SoftwareActionCommands {
    private SoftwareActionCommands() {}

    public record Plan(String command, String simulation, String installedCheck,
                       boolean mutating, boolean typedConfirmation) {}

    private static final Set<String> PACKAGE_OPERATIONS = Set.of("upgrade", "reinstall", "remove", "purge");
    private static final Set<String> SERVICE_OPERATIONS = Set.of("start", "stop", "restart", "reload",
            "enable", "disable", "mask", "unmask", "reset-failed");

    public static Plan plan(String category, String action, String target, String newName) {
        if (category == null || action == null || target == null) throw invalid("Action and target are required.");
        return switch (category) {
            case "manual", "installed" -> packagePlan(action, target);
            case "services" -> servicePlan(action, target);
            case "local" -> localPlan(action, target, newName);
            default -> throw invalid("Unknown inventory category.");
        };
    }

    private static Plan packagePlan(String action, String target) {
        if (action.equals("refresh-index") || action.equals("clean-cache")) {
            if (!target.equals("@apt")) throw invalid("Invalid APT operation target.");
            String command = action.equals("refresh-index") ? "apt-get update" : "apt-get clean";
            return new Plan(root(command), null, null, true, action.equals("clean-cache"));
        }
        if (target.length() > 200 || !target.matches("[a-z0-9][a-z0-9+.-]*(?::[a-z0-9][a-z0-9-]*)?")
                || target.endsWith("+") || target.endsWith("-")) {
            // APT treats bare trailing +/- as install/remove action modifiers.
            throw invalid("Unsupported package identifier. Use a package with a specific architecture.");
        }
        String arg = quote(target);
        String check = "LC_ALL=C dpkg-query -W -f='${db:Status-Abbrev}\\n' -- " + arg;
        if (action.equals("details")) {
            return new Plan("export LC_ALL=C; dpkg-query -s -- " + arg + "; apt-cache policy -- " + arg,
                    null, check, false, false);
        }
        if (PACKAGE_OPERATIONS.contains(action)) {
            String operation = switch (action) {
                case "upgrade" -> "--no-remove --only-upgrade install";
                case "reinstall" -> "--no-remove --reinstall install";
                case "remove" -> "remove";
                case "purge" -> "purge";
                default -> throw invalid("Unknown package action.");
            };
            return new Plan(root("env DEBIAN_FRONTEND=noninteractive apt-get -y "
                    + "-o Dpkg::Options::=--force-confold " + operation + " -- " + arg),
                    root("apt-get -s " + operation + " -- " + arg), check, true,
                    action.equals("remove") || action.equals("purge"));
        }
        String mark = switch (action) {
            case "mark-manual" -> "manual";
            case "mark-auto" -> "auto";
            case "hold" -> "hold";
            case "unhold" -> "unhold";
            default -> throw invalid("Unknown package action.");
        };
        return new Plan(root("apt-mark " + mark + " -- " + arg), null, check, true, false);
    }

    private static Plan servicePlan(String action, String target) {
        if (target.length() > 255 || !target.matches("(?:[A-Za-z0-9_.:@-]|\\\\x[0-9a-fA-F]{2})+\\.service"))
            throw invalid("Unsupported systemd service name.");
        String arg = quote(target);
        if (action.equals("details")) return new Plan("LC_ALL=C SYSTEMD_COLORS=0 systemctl show --no-pager "
                + "--property=Id,Description,LoadState,ActiveState,SubState,UnitFileState,MainPID,CanReload,FragmentPath -- " + arg,
                null, null, false, false);
        if (action.equals("logs")) return new Plan(root("journalctl --no-pager -n 100 --unit=" + arg),
                null, null, false, false);
        if (!SERVICE_OPERATIONS.contains(action)) throw invalid("Unknown service action.");
        if (target.endsWith("@.service") && Set.of("start", "stop", "restart", "reload", "reset-failed").contains(action))
            throw invalid("A service template needs a specific instance.");
        boolean risk = Set.of("stop", "restart", "disable", "mask").contains(action);
        return new Plan(root("systemctl --no-pager " + action + " -- " + arg), null, null, true, risk);
    }

    private static Plan localPlan(String action, String target, String newName) {
        String root = target.startsWith("/usr/local/bin/") ? "/usr/local/bin"
                : target.startsWith("/opt/") ? "/opt" : null;
        if (root == null || target.length() > 4096 || !validName(target.substring(root.length() + 1)))
            throw invalid("Only direct entries of /usr/local/bin and /opt are supported.");
        String src = quote(target);
        // Do not follow symlinked inventory directories; local actions use the
        // existing SSH account without escalating privileges.
        String guard = root.equals("/opt") ? "[ ! -L /opt ] && [ -d /opt ]"
                : "[ ! -L /usr ] && [ ! -L /usr/local ] && [ ! -L /usr/local/bin ] && [ -d /usr/local/bin ]";
        String prefix = guard + " || exit 23; ";
        String exists = "[ -e " + src + " ] || [ -L " + src + " ]";
        return switch (action) {
            case "details" -> new Plan(prefix + "stat -- " + src, null, null, false, false);
            case "rename" -> {
                if (!validName(newName)) throw invalid("Enter a valid filename without slash or control characters.");
                String dst = quote(root + "/" + newName);
                if (target.equals(root + "/" + newName)) throw invalid("The new name must be different.");
                yield new Plan(prefix + "( " + exists + " ) || exit 24; "
                        + "if [ -e " + dst + " ] || [ -L " + dst + " ]; then exit 25; fi; "
                        + "mv -T -n -- " + src + " " + dst + " && ! ( " + exists + " )",
                        null, null, true, true);
            }
            case "delete" -> new Plan(prefix + "if [ -L " + src + " ] || [ -f " + src
                    + " ]; then rm -- " + src + "; elif [ -d " + src + " ]; then rmdir -- "
                    + src + "; else exit 24; fi", null, null, true, true);
            default -> throw invalid("Unknown local software action.");
        };
    }

    private static boolean validName(String s) {
        if (s == null || s.isBlank() || s.equals(".") || s.equals("..") || s.contains("/")
                || s.getBytes(StandardCharsets.UTF_8).length > 255) return false;
        return s.codePoints().noneMatch(Character::isISOControl);
    }

    private static String quote(String value) {
        return "'" + value.replace("'", "'\"'\"'") + "'";
    }

    private static String root(String command) {
        return "export LC_ALL=C SYSTEMD_COLORS=0; if [ \"$(id -u)\" = 0 ]; then "
                + command + "; else sudo -n env LC_ALL=C SYSTEMD_COLORS=0 " + command + "; fi";
    }

    private static IllegalArgumentException invalid(String message) {
        return new IllegalArgumentException(message);
    }
}
