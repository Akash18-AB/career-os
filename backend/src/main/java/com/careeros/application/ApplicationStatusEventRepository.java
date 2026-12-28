package com.careeros.application;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ApplicationStatusEventRepository
        extends JpaRepository<ApplicationStatusEvent, UUID> {

    List<ApplicationStatusEvent>
    findByApplication_IdAndUser_EmailOrderByChangedAtAsc(
            UUID applicationId, String email);

    @Query(value = """
        select cast(date_trunc('month', changed_at at time zone 'UTC') as date)
                   as "monthStart",
               count(*) as "activityCount"
        from application_status_events
        where user_id = (
            select id from users where email = :email
        )
          and changed_at >= :since
        group by date_trunc('month', changed_at at time zone 'UTC')
        order by "monthStart"
        """, nativeQuery = true)
    List<MonthlyActivityProjection> countActivityByMonth(
            @Param("email") String email,
            @Param("since") Instant since);
}
