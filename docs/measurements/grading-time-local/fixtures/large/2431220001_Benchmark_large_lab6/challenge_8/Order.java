import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

public class Order {
    private String id;
    private LocalDate orderDate;
    private Customer c;
    private Map<MenuItem, Integer> items;

    public Order() {
        this.id = UUID.randomUUID().toString();
        this.orderDate = LocalDate.now();
        this.items = new HashMap<>();
    }

    public Order(Customer c) {
        this();
        this.c = c;
    }

    public void addMenuItem(MenuItem m) {
        if (m != null) {
            items.merge(m, 1, Integer::sum);
        }
    }

    public void removeMenuItem(MenuItem m) {
        Integer quantity = items.get(m);
        if (quantity == null) {
            return;
        }
        if (quantity <= 1) {
            items.remove(m);
        } else {
            items.put(m, quantity - 1);
        }
    }

    public double getSubTotal() {
        double subTotal = 0.0;
        for (Map.Entry<MenuItem, Integer> entry : items.entrySet()) {
            subTotal += entry.getKey().getPrice() * entry.getValue();
        }
        return subTotal;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public LocalDate getOrderDate() {
        return orderDate;
    }

    public void setOrderDate(LocalDate orderDate) {
        this.orderDate = orderDate;
    }

    public Customer getC() {
        return c;
    }

    public void setC(Customer c) {
        this.c = c;
    }

    public Map<MenuItem, Integer> getItems() {
        return items;
    }

    public void setItems(Map<MenuItem, Integer> items) {
        this.items = items;
    }
}
