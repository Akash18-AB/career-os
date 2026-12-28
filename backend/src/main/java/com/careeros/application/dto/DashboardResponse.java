package com.careeros.application.dto;

import com.careeros.application.ApplicationStatus;

import java.util.List;

public record DashboardResponse(
    long totalApplications,
    long activeApplications,
    long interviews,
    long offers,
    long rejections,
    double responseRate,
    List<StatusCount> statusBreakdown,
    List<ActivityPoint> applicationActivity,
    List<ApplicationResponse> recentApplications,
    List<ApplicationResponse> upcomingInterviews
) {
    public record StatusCount(ApplicationStatus status, long count) {
    }

    public record ActivityPoint(String month, long count) {
    }
}
