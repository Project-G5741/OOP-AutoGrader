public class Order {
    private String orderId;
    private double value;

    public Order(String orderId, double value) {
        this.orderId = orderId;
        this.value = value;
    }

    public String getOrderId() {
        return orderId;
    }

    public double getValue() {
        return value;
    }
}
