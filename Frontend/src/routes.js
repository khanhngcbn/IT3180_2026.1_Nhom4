import React from 'react';
import { Icon } from '@chakra-ui/react';
import {
  MdPlaylistAdd,
  MdBarChart,
  MdPerson,
  MdLock,
  MdOutlineShoppingCart,
  MdFeedback,
  MdHome,
  MdPayment,
  MdLocalParking,
  MdAttachMoney,
  MdReceiptLong,
  MdElectricalServices,
  MdLibraryBooks,
  MdSell,
  MdPeople,
  MdManageAccounts,
  MdNotifications,
  MdExplore,
  MdLocationCity,
} from 'react-icons/md';

// Admin Imports
import NFTMarketplace from 'views/admin/marketplace';
import Profile from 'views/admin/profile';
import Complaint from 'views/user/complaint';
import UserProfile from 'views/user/profile';
import Contributions from 'views/admin/contributions';
import UserContribution from 'views/user/contribution';
import InvoicesAdmin from "views/admin/invoices";
import UserInvoice from "views/user/invoice";
import FeeUnitList from "views/admin/feeUnit/FeeUnitList";
import FeeUnitForm from "views/admin/feeUnit/FeeUnitForm";
import BulkBillCreation from "views/admin/utilities/BulkBillCreation";
import UtilityBillsCreation from "views/admin/utilities/UtilityBillsCreation";
import Notif from "views/admin/notif";
import Bill from "views/admin/bill";
import AdminCar from "views/admin/parking";

// User Imports (if there are differences in the future)
import UserCar from 'views/user/car';
import UserPay from 'views/user/payment';
// Auth Imports
import SignInCentered from 'views/auth/signIn';
import SignUpCentered from 'views/auth/signUp';
import VerifySignUpCentered from 'views/auth/verify';
import ForgotSignUpCentered from 'views/auth/forgotPassword';
import VerifyForgotSignUpCentered from 'views/auth/verifyForgot';
import AdminComplaint from 'views/admin/complaint';
import AdminApartment from 'views/admin/apartment';
import UserTable from 'views/admin/user';
import ResidentDirectory from 'views/admin/residents';
import UserHomePage from 'views/user/homepage';
import AdminHomePage from 'views/admin/homepage';
// Admin routes
export const adminRoutes = [
  {
    name: 'Admin Main Dashboard',
    nameKey: 'route.admin.dashboard',
    layout: '/admin',
    path: '/data-tables',
    icon: (
      <Icon
        as={MdLocationCity}
        width="20px"
        height="20px"
        color="inherit"
      />
    ),
    component: <AdminHomePage />,
    secondary: true,
  },
  {
    name: 'Profile',
    nameKey: 'route.admin.profile',
    layout: '/admin',
    path: '/profile',
    icon: <Icon as={MdPerson} width="20px" height="20px" color="inherit" />,
    component: <Profile />,
  },
  {
    name: 'Resident Complaints',
    nameKey: 'route.admin.complaints',
    layout: '/admin',
    path: '/complaint',
    icon: <Icon as={MdFeedback} width="20px" height="20px" color="inherit" />,
    component: <AdminComplaint />,
  },
  {
    name: 'Apartment Management',
    nameKey: 'route.admin.apartments',
    layout: '/admin',
    path: '/apartment',
    icon: <Icon as={MdHome} width="20px" height="20px" color="inherit" />,
    component: <AdminApartment />,
  },
  {
    name: 'Resident Management',
    nameKey: 'route.admin.residents',
    layout: '/admin',
    path: '/residents',
    icon: <Icon as={MdPeople} width="20px" height="20px" color="inherit" />,
    component: <ResidentDirectory />,
  },
  {
    name: 'Account Management',
    nameKey: 'route.admin.accounts',
    layout: '/admin',
    path: '/accounts',
    icon: <Icon as={MdManageAccounts} width="20px" height="20px" color="inherit" />,
    component: <UserTable />,
  },
  {
    name: 'Bill Management',
    nameKey: 'route.admin.bills',
    layout: '/admin',
    path: '/bill',
    icon: <Icon as={MdReceiptLong} width="20px" height="20px" color="inherit" />,
    component: <Bill />,
  },
  {
    name: 'Contributions Management',
    nameKey: 'route.admin.contributions',
    layout: '/admin',
    path: '/contributions',
    icon: <Icon as={MdAttachMoney} width="20px" height="20px" color="inherit" />,
    component: <Contributions />,
  },
  {
    name: 'Invoice Management',
    nameKey: 'route.admin.invoices',
    layout: '/admin',
    path: '/invoices',
    icon: <Icon as={MdLibraryBooks} width="20px" height="20px" color="inherit" />,
    component: <InvoicesAdmin />,
  },
  {
    name: 'Fee Unit Management',
    nameKey: 'route.admin.feeUnits',
    layout: '/admin',
    path: '/fee-units',
    icon: <Icon as={MdSell} width="20px" height="20px" color="inherit" />,
    component: <FeeUnitForm />,
  },
  {
    name: 'Bills for All Apartments',
    nameKey: 'route.admin.bulkBills',
    layout: '/admin',
    path: '/bulk-bills',
    icon: <Icon as={MdPlaylistAdd} width="20px" height="20px" color="inherit" />,
    component: <BulkBillCreation />,
  },
  {
    name: 'Utility Bills Creation',
    nameKey: 'route.admin.utilityBills',
    layout: '/admin',
    path: '/utility-bills',
    icon: <Icon as={MdElectricalServices} width="20px" height="20px" color="inherit" />,
    component: <UtilityBillsCreation />,
  },
  {
    name: 'Notification Service',
    nameKey: 'route.admin.notifications',
    layout: '/admin',
    path: '/notifications',
    icon: <Icon as={MdNotifications} width="20px" height="20px" color="inherit" />,
    component: <Notif />,
  },
  {
    name: 'Parking Booking Service',
    nameKey: 'route.admin.parking',
    layout: '/admin',
    path: '/car',
    icon: <Icon as={MdLocalParking} width="20px" height="20px" color="inherit" />,
    component: <AdminCar />,
  },
];

// User routes
export const userRoutes = [
    {
    name: 'User Profile',
    nameKey: 'route.user.profile',
    layout: '/user',
    path: '/profile-user',
    icon: <Icon as={MdPerson} width="20px" height="20px" color="inherit" />,
    component: <UserProfile />,
  },
  {
    name: 'User Homepage',
    nameKey: 'route.user.homepage',
    layout: '/user',
    path: '/profile',
    icon: <Icon as={MdPerson} width="20px" height="20px" color="inherit" />,
    component: <UserHomePage />,
  },
  {
    name: 'Resident Complaint Service',
    nameKey: 'route.user.complaints',
    layout: '/user',
    path: '/complaint',
    icon: <Icon as={MdFeedback} width="20px" height="20px" color="inherit" />,
    component: <Complaint />,
  },
  {
    name: 'Parking Booking Service',
    nameKey: 'route.user.parking',
    layout: '/user',
    path: '/car',
    icon: <Icon as={MdLocalParking} width="20px" height="20px" color="inherit" />,
    component: <UserCar />,
  },
  {
    name: 'Bill Payment Service',
    nameKey: 'route.user.payment',
    layout: '/user',
    path: '/payment',
    icon: <Icon as={MdPayment} width="20px" height="20px" color="inherit" />,
    component: <UserPay />,
  },
  {
    name: 'Contribution Service',
    nameKey: 'route.user.contributions',
    layout: '/user',
    path: '/contribution',
    icon: <Icon as={MdAttachMoney} width="20px" height="20px" color="inherit" />,
    component: <UserContribution />,
  },
  {
    name: 'Invoices',
    nameKey: 'route.user.invoices',
    layout: '/user',
    path: '/invoice',
    icon: <Icon as={MdReceiptLong} width="20px" height="20px" color="inherit" />,
    component: <UserInvoice />,
  },
];

// Auth routes
export const authRoutes = [
  {
    name: 'Sign In',
    nameKey: 'route.auth.signIn',
    layout: '/auth',
    path: '/sign-in',
    icon: <Icon as={MdLock} width="20px" height="20px" color="inherit" />,
    component: <SignInCentered />,
  },
  {
    nameKey: 'route.auth.signUp',
    layout: '/auth',
    path: '/sign-up',
    component: <SignUpCentered />,
  },
  {
    nameKey: 'route.auth.verify',
    layout: '/auth',
    path: '/verify',
    component: <VerifySignUpCentered />,
  },
  {
    nameKey: 'route.auth.forgotPassword',
    layout: '/auth',
    path: '/forgot-password',
    component: <ForgotSignUpCentered />,
  },
  {
    nameKey: 'route.auth.verifyForgot',
    layout: '/auth',
    path: '/verify-forgot-password',
    component: <VerifyForgotSignUpCentered />,
  },
];

// Combine all routes
const routes = [...adminRoutes, ...userRoutes, ...authRoutes];

export default routes;
