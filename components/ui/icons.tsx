/**
 * Single icon source for the whole app, backed by lucide-react.
 *
 * Every component must import icons from here — never from "lucide-react"
 * directly — so the icon set stays consistent and can be swapped in one place.
 * Icons inherit `currentColor` and are sized by context (e.g. `.btn svg`,
 * `.nav-link svg`) or an explicit className.
 */
export {
  Menu as MenuIcon,
  X as CloseIcon,
  SlidersHorizontal as FilterIcon,
  Package as OrdersIcon,
  Heart as HeartIcon,
  ShoppingCart as CartIcon,
  ShoppingBag as ShoppingBagIcon,
  CircleUserRound as UserIcon,
  ArrowRight as ArrowRightIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  ChevronDown as ChevronDownIcon,
  Star as StarIcon,
  StarHalf as StarHalfIcon,
  Globe as GlobeIcon,
  Search as SearchIcon,
  Minus as MinusIcon,
  Plus as PlusIcon,
  Trash2 as TrashIcon,
  PencilLine as PencilIcon,
  CircleCheck as CheckCircleIcon,
  Zap as DealIcon,
  Coins as CoinsIcon,
} from "lucide-react";
