import java.util.ArrayList;
import java.util.List;

public class ShoppingCart {
    private List<ShoppingItem> items;
    private PaymentStrategy paymentStrategy;

    public ShoppingCart() {
        this.items = new ArrayList<>();
    }

    public void addItem(ShoppingItem item) {
        if (item != null) {
            items.add(item);
        }
    }

    public double calculateTotal() {
        double total = 0.0;
        for (ShoppingItem item : items) {
            total += item.getCost();
        }
        return total;
    }

    public void setPaymentStrategy(PaymentStrategy strategy) {
        this.paymentStrategy = strategy;
    }

    public void checkout() {
        if (paymentStrategy != null) {
            paymentStrategy.pay(calculateTotal());
        }
    }
}
