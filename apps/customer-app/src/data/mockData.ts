import type { Category, DeliveryAddress } from '../types/models';

export const categories: Category[] = [
  {
    id: 'grocery',
    label: 'Groceries',
    kannadaLabel: 'ದಿನಸಿ ವಸ್ತುಗಳು',
    icon: 'cart-outline',
    color: '#E6ECFF',
  },
  {
    id: 'medical',
    label: 'Medicines',
    kannadaLabel: 'ಔಷಧಿಗಳು',
    icon: 'medical-bag',
    color: '#FDE6DE',
  },
  {
    id: 'bakery',
    label: 'Daily Needs',
    kannadaLabel: 'ದೈನಂದಿನ ಅಗತ್ಯಗಳು',
    icon: 'silverware-fork-knife',
    color: '#E6F6EA',
  },
  {
    id: 'snacks',
    label: 'Offers',
    kannadaLabel: 'ಆಫರ್‌ಗಳು',
    icon: 'brightness-percent',
    color: '#F4EFE6',
  },
];

export const selectedAddress: DeliveryAddress = {
  name: 'Rajesh Kumar',
  line1: 'House No. 42, Green Fields Colony',
  line2: 'Near Rural Bank',
  district: 'Mandya, Karnataka',
  pincode: '571401',
};

export const profileStatCards = [
  { label: 'Orders', color: '#EDE6FF' },
  { label: 'Saved', color: '#DCEFFF' },
  { label: 'Rating', color: '#DFF3E5' },
];
