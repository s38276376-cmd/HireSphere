import { createContext, useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import {
  addLiveNotification,
  dismissLiveToast,
  fetchNotifications,
  resetNotifications,
} from '../redux/notificationSlice';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);
  const liveToast = useSelector((state) => state.notifications.liveToast);

  useEffect(() => {
    if (!token || !user) {
      dispatch(resetNotifications());
      return undefined;
    }

    dispatch(fetchNotifications());

    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (notification) => {
      dispatch(addLiveNotification(notification));
    });

    return () => {
      socket.disconnect();
    };
  }, [token, user, dispatch]);

  useEffect(() => {
    if (!liveToast) return undefined;
    const timer = setTimeout(() => {
      dispatch(dismissLiveToast());
    }, 5500);
    return () => clearTimeout(timer);
  }, [liveToast, dispatch]);

  return (
    <SocketContext.Provider value={{}}>
      {children}
      {liveToast && (
        <div
          className="position-fixed bottom-0 end-0 p-3"
          style={{ zIndex: 1080, maxWidth: '360px' }}
        >
          <div className="hs-card shadow-lg border-warning">
            <div className="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div className="fw-bold small text-uppercase hs-text-accent">
                  {liveToast.title || 'New Notification'}
                </div>
                <div className="small mt-1">{liveToast.message}</div>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={() => dispatch(dismissLiveToast())}
              />
            </div>
          </div>
        </div>
      )}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
