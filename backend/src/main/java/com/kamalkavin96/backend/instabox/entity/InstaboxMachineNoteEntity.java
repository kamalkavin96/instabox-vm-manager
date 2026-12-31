package com.kamalkavin96.backend.instabox.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import java.time.Instant;

@Entity
@Table(name = "instabox_machine_notes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class InstaboxMachineNoteEntity {
    @Id
    @Column(name = "machine_pk")
    private Long machinePk;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "machine_pk")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private InstaboxMachineEntity machine;

    @Column(name = "note_text", nullable = false, columnDefinition = "TEXT")
    private String noteText;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(name = "revision", nullable = false)
    private Long revision;

    public InstaboxMachineNoteEntity(InstaboxMachineEntity machine, String noteText, Instant updatedAt) {
        this.machine = machine;
        this.machinePk = machine.getId();
        update(noteText, updatedAt);
    }

    public void update(String noteText, Instant updatedAt) {
        this.noteText = noteText;
        this.updatedAt = updatedAt;
    }
}
