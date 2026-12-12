public class NotificationManager {
    private INotificationService notificationService;

    public NotificationManager(INotificationService notificationService) {
        this.notificationService = notificationService;
    }

    public void notifyUser(String message) {
        if (notificationService != null) {
            notificationService.send(message);
        }
    }
}
