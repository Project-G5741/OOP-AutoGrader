import java.util.ArrayList;
import java.util.List;

public class EmailSubscriber implements Observer {
    private final List<String> inbox = new ArrayList<>();

    public EmailSubscriber() {
    }

    @Override
    public void update(String message) {
        inbox.add(message);
    }
}
