import '@fontsource-variable/nunito';
import './style.css';
import { initRouter } from './router';
import { initTheme } from './theme';
import { initBackButton, syncReminders } from './native';

void initTheme();
initRouter(document.getElementById('app')!);
initBackButton();
// rappels des prochains jours recalculés à chaque ouverture (série, jour déjà joué)
void syncReminders();
