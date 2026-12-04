import '@fontsource-variable/nunito';
import './style.css';
import { initRouter } from './router';
import { initBackButton } from './native';

initRouter(document.getElementById('app')!);
initBackButton();
