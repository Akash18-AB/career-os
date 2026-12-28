package com.careeros.application;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface JobApplicationRepository
        extends JpaRepository<JobApplication, UUID>,
        JpaSpecificationExecutor<JobApplication> {

    @Query("""
        select a from JobApplication a
        where a.id = :id and a.user.email = :email
        """)
    Optional<JobApplication> findOwnedById(
            @Param("id") UUID id, @Param("email") String email);

    List<JobApplication> findTop5ByUser_EmailOrderByCreatedAtDesc(String email);

    List<JobApplication> findTop5ByUser_EmailAndStatusAndInterviewDateGreaterThanEqualOrderByInterviewDateAsc(
            String email, ApplicationStatus status, LocalDate interviewDate);

    @Query("""
        select a.status as status, count(a) as applicationCount
        from JobApplication a
        where a.user.email = :email
        group by a.status
        """)
    List<ApplicationStatusCountProjection> countStatusesByUserEmail(
            @Param("email") String email);
}
