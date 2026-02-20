import AppRedirect from './pages/AppRedirect';
import Dashboard from './pages/Dashboard';
import Goals from './pages/Goals';
import History from './pages/History';
import Home from './pages/Home';
import Map from './pages/Map';
import Restaurants from './pages/Restaurants';
import WeeklyPlan from './pages/WeeklyPlan';
import AdminSeed from './pages/AdminSeed';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AppRedirect": AppRedirect,
    "Dashboard": Dashboard,
    "Goals": Goals,
    "History": History,
    "Home": Home,
    "Map": Map,
    "Restaurants": Restaurants,
    "WeeklyPlan": WeeklyPlan,
    "AdminSeed": AdminSeed,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};