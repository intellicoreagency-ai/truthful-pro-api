import {registerRootComponent} from 'expo';
import App from './App';
import ManagerApp from './ManagerApp';
// One codebase, two Android apps: the customer app, or the manager dashboard when built with the "manager" EAS profile.
registerRootComponent(process.env.EXPO_PUBLIC_APP_VARIANT==='manager'?ManagerApp:App);
