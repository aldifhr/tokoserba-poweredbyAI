export interface CheckoutForm {
  name: string;
  email: string;
  phone: string;
  address: string;
  province: string;
  city: string;
  postalCode: string;
  paymentMethod: string;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutForm, string>>;

export function validateCheckout(form: CheckoutForm): CheckoutErrors {
  const errors: CheckoutErrors = {};

  if (form.name.trim().length < 3) {
    errors.name = "Full name must be at least 3 characters.";
  }

  if (!/^[^\s@]+@[^\s@]+$/.test(form.email.trim())) {
    errors.email = "Enter a valid email address, for example: name@example.com.";
  }

  if (!/^08\d{7,11}$/.test(form.phone.trim())) {
    errors.phone = "Phone number must start with 08 and contain 10–13 digits.";
  }

  if (form.address.trim().length < 10) {
    errors.address = "Address must be at least 10 characters.";
  }

  if (!form.province) {
    errors.province = "Please select the destination province.";
  }

  if (form.city.trim().length === 0) {
    errors.city = "City is required.";
  }

  if (!/^\d{4,5}$/.test(form.postalCode.trim())) {
    errors.postalCode = "Postal code must consist of 5 digits.";
  }

  if (!form.paymentMethod) {
    errors.paymentMethod = "Please select a payment method.";
  }

  return errors;
}
