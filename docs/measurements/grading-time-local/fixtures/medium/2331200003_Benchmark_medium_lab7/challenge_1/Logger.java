import java.util.ArrayList;
import java.util.List;

public class Logger {
    private static Logger instance;

    private final List<String> messages = new ArrayList<>();

    private Logger() {
    }

    public static synchronized Logger getInstance() {
        if (instance == null) {
            instance = new Logger();
        }
        return instance;
    }

    public void log(String message) {
        messages.add(message);
    }
}
