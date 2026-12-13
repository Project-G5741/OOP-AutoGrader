public class FastShippingService implements IShippingService {

    public FastShippingService() {
    }

    @Override
    public void ship(Order order) {
        System.out.println("Fast shipping for order " + order.getOrderId());
    }
}
