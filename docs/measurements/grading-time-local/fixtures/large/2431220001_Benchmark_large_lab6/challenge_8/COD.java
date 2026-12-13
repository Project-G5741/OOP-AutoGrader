public class COD implements PaymentMethod {

    public COD() {
    }

    @Override
    public void pay(double amount) {
        System.out.printf("Paid $%.2f in cash on delivery%n", amount);
    }
}
