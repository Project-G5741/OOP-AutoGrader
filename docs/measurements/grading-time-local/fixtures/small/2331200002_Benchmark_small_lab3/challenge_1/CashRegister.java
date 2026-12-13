public class CashRegister {
    public static final double TAX_RATE = 0.06;

    private int quantity;
    private RetailItem item;

    public CashRegister(RetailItem item, int quantity) {
        this.item = item;
        this.quantity = quantity;
    }

    public double getTotal() {
        return getSubtotal() + getTax();
    }

    public double getTax() {
        return getSubtotal() * TAX_RATE;
    }

    public double getSubtotal() {
        return item != null ? item.getPrice() * quantity : 0.0;
    }
}
