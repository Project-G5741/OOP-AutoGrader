public class BikeDelivery implements DeliveryMethod {

    public BikeDelivery() {
    }

    @Override
    public void process(String orderID) {
        System.out.println("Order " + orderID + " is being delivered by bike");
    }
}
