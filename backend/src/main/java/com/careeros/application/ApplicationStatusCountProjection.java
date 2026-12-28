package com.careeros.application;

public interface ApplicationStatusCountProjection {
    ApplicationStatus getStatus();
    long getApplicationCount();
}
