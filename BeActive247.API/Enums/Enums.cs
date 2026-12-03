namespace BeActive247.API.Enums;
public enum UserRole { Customer, Driver, Admin }
public enum BookingType { Hourly, OneWayDrop, RoundTrip, Outstation, Daily }
public enum BookingStatus { Requested, Searching, Assigned, DriverArrived, Started, Completed, CancelledByCustomer, CancelledByDriver, CancelledByAdmin, NoDriverFound }
public enum DriverApprovalStatus { Pending, Approved, Rejected, Blocked }
public enum DocumentType { DrivingLicense, Aadhaar, Photo, PoliceVerification }
public enum TransmissionType { Manual, Automatic }
public enum PaymentMethod { Cash }
public enum PaymentStatus { Pending, Paid }
public enum CommissionStatus { Due, Settled }
public enum TicketStatus { Open, InProgress, Resolved }
