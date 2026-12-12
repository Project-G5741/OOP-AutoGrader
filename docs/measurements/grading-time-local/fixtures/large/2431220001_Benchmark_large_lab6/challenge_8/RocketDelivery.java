public class RocketDelivery implements DeliveryMethod {

    public RocketDelivery() {
    }

    @Override
    public void process(String orderID) {
        System.out.println("Order " + orderID + " is being delivered by rocket");
    }
}
