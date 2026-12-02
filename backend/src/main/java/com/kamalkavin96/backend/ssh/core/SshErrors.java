package com.kamalkavin96.backend.ssh.core;

public final class SshErrors {

    private static final int MAX_LENGTH = 500;

    private SshErrors() {
    }

    /** "Type: message" plus the root cause when different; bounded in length. */
    public static String describe(Throwable e) {
        Throwable root = e;
        for (int i = 0; i < 10 && root.getCause() != null && root.getCause() != root; i++) {
            root = root.getCause();
        }
        String text = root == e ? name(e) : name(e) + " <- " + name(root);
        return text.length() > MAX_LENGTH ? text.substring(0, MAX_LENGTH) : text;
    }

    private static String name(Throwable t) {
        String type = t.getClass().getSimpleName();
        return t.getMessage() == null ? type : type + ": " + t.getMessage();
    }
}
