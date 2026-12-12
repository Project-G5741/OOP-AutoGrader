import java.util.ArrayList;
import java.util.List;

public class SMSSubscriber implements Observer {
    private final List<String> inbox = new ArrayList<>();

    @Override
    public void update(String message) {
        inbox.add(message);
    }
}
