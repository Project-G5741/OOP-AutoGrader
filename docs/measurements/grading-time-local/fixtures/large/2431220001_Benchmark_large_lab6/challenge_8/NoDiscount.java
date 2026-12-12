public class NoDiscount implements Discount {

    public NoDiscount() {
    }

    @Override
    public double execute(double amount) {
        return amount;
    }
}
