public class StandardShippingService implements IShippingService {

    public StandardShippingService() {
    }

    @Override
    public void ship(Order order) {
        System.out.println("Standard shipping for order " + order.getOrderId());
    }
}
