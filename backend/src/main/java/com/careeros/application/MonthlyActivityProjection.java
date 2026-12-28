package com.careeros.application;

import java.time.LocalDate;

public interface MonthlyActivityProjection {
    LocalDate getMonthStart();
    long getActivityCount();
}
