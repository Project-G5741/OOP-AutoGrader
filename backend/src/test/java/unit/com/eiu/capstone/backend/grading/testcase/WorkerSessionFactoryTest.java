package unit.com.eiu.capstone.backend.grading.testcase;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.file.Path;

import org.junit.jupiter.api.Test;

import com.eiu.capstone.backend.grading.testcase.WorkerProcessClient;
import com.eiu.capstone.backend.grading.testcase.WorkerSession;
import com.eiu.capstone.backend.grading.testcase.WorkerSessionFactory;
import com.eiu.capstone.backend.grading.testcase.WorkerSpawnException;

class WorkerSessionFactoryTest {

    @Test
    void openStartsLocalWorker() {
        WorkerProcessClient local = mock(WorkerProcessClient.class);
        WorkerSession session = mock(WorkerSession.class);
        when(local.start()).thenReturn(session);

        WorkerSessionFactory factory = new WorkerSessionFactory(local);
        factory.open(Path.of("/tmp/classes"), 3);

        verify(local).start();
    }

    @Test
    void openSurvivesSpawnFailure() {
        WorkerProcessClient local = mock(WorkerProcessClient.class);
        when(local.start()).thenThrow(new WorkerSpawnException("no jar"));

        WorkerSessionFactory factory = new WorkerSessionFactory(local);
        factory.open(Path.of("/tmp/classes"), 3);

        verify(local).start();
    }
}
