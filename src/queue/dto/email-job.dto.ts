export interface EmailJobDto {
  to: string;
  subject: string;
  template: string;
  context: Record<string, any>;
  type:
    | 'welcome'
    | 'password-reset'
    | 'email-confirmation'
    | 'account-deactivation'
    | 'reservation-pending'
    | 'reservation-confirmed'
    | 'reservation-cancelled'
    | 'reservation-completed'
    | 'reservation-corrupted';
}
