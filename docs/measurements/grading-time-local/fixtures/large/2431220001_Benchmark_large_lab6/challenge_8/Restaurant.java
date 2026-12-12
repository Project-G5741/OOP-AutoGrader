import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class Restaurant {
    private String id;
    private String name;
    private String location;
    private double rating;
    private String phoneNumber;
    private List<MenuItem> menu;

    public Restaurant() {
        this.id = UUID.randomUUID().toString();
        this.menu = new ArrayList<>();
    }

    public Restaurant(String name, String location, String phoneNumber) {
        this();
        this.name = name;
        this.location = location;
        this.phoneNumber = phoneNumber;
    }

    public void addMenuItem(MenuItem m) {
        if (m != null && !menu.contains(m)) {
            menu.add(m);
        }
    }

    public void removeMenuItem(MenuItem m) {
        menu.remove(m);
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public double getRating() {
        return rating;
    }

    public void setRating(double rating) {
        this.rating = rating;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public List<MenuItem> getMenu() {
        return menu;
    }

    public void setMenu(List<MenuItem> menu) {
        this.menu = menu;
    }
}
