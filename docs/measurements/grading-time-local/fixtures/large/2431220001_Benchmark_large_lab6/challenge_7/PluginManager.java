import java.util.ArrayList;
import java.util.List;

public class PluginManager {
    private List<IPlugin> plugins;

    public PluginManager() {
        this.plugins = new ArrayList<>();
    }

    public void register(IPlugin plugin) {
        if (plugin != null) {
            plugins.add(plugin);
        }
    }

    public void runAll() {
        for (IPlugin plugin : plugins) {
            plugin.execute();
        }
    }
}
