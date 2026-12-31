package com.kamalkavin96.backend.instabox.repository;

import com.kamalkavin96.backend.instabox.entity.InstaboxMachineNoteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface InstaboxMachineNoteRepository extends JpaRepository<InstaboxMachineNoteEntity, Long> {
    @Query("select n.machine.machineId from InstaboxMachineNoteEntity n where n.noteText <> ''")
    List<String> findMachineIdsWithNotes();
}
