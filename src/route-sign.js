import {STOPS_PER_OUTING} from './routes.js';
import './route-sign.css';

export function renderRouteSign(element, title, completed) {
  const progress = element.querySelector('#progress');
  progress.textContent = title + ' · ' + completed + ' / ' + STOPS_PER_OUTING;
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-label', title + '的街坊委托');
  progress.setAttribute('aria-valuemin', '0');
  progress.setAttribute('aria-valuemax', String(STOPS_PER_OUTING));
  progress.setAttribute('aria-valuenow', String(completed));
  progress.setAttribute('aria-valuetext', '已经帮忙 ' + completed + ' 站，共 ' + STOPS_PER_OUTING + ' 站');
  const titleElement = element.querySelector('#route-title');
  titleElement.textContent = title;
  titleElement.setAttribute('aria-hidden', 'true');

  const stops = Array.from({length: STOPS_PER_OUTING}, (_, index) => {
    const shop = document.createElement('span');
    shop.className = 'route-shop';
    shop.dataset.state = index < completed ? 'done' : index === completed ? 'current' : 'ahead';
    const door = document.createElement('i');
    door.className = 'route-door';
    shop.append(door);
    return shop;
  });
  element.querySelector('#route-stops').replaceChildren(...stops);
}
