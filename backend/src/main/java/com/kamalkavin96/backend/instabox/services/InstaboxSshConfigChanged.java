package com.kamalkavin96.backend.instabox.services;

/** Published after a successful credential write; no credentials in the event. */
public record InstaboxSshConfigChanged(String vmId, boolean removed) {}
