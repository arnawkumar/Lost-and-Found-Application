import {
  Smartphone,
  Laptop,
  Wallet,
  Briefcase,
  FileText,
  KeyRound,
  Watch,
  Gem,
  Shirt,
  Package,
} from 'lucide-react';

const ICON_MAP = {
  Smartphone,
  Laptop,
  Wallet,
  Briefcase,
  FileText,
  KeyRound,
  Watch,
  Gem,
  Shirt,
  Package,
};

const NAME_FALLBACK = {
  'Mobile Phones': Smartphone,
  Laptops: Laptop,
  Wallets: Wallet,
  Bags: Briefcase,
  Documents: FileText,
  Keys: KeyRound,
  Watches: Watch,
  Jewellery: Gem,
  Clothing: Shirt,
  Other: Package,
};

export default function CategoryIcon({ iconName, categoryName, className = 'w-5 h-5' }) {
  const IconComponent = ICON_MAP[iconName] || NAME_FALLBACK[categoryName] || Package;
  return <IconComponent className={className} />;
}
