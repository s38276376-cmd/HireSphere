import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { notificationService } from '../services/notificationService';

export const fetchNotifications = createAsyncThunk(
  'notifications/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const res = await notificationService.getAll();
      return res.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const markNotificationAsRead = createAsyncThunk(
  'notifications/markRead',
  async (id) => {
    const res = await notificationService.markRead(id);
    return res.data.notification;
  }
);

export const markAllNotificationsAsRead = createAsyncThunk(
  'notifications/markAllRead',
  async () => {
    await notificationService.markAllRead();
    return true;
  }
);

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    unreadCount: 0,
    loading: false,
    liveToast: null,
  },
  reducers: {
    addLiveNotification: (state, action) => {
      const incoming = action.payload;
      if (!state.items.some((item) => item._id === incoming._id)) {
        state.items.unshift(incoming);
        state.unreadCount += 1;
        state.liveToast = incoming;
      }
    },
    dismissLiveToast: (state) => {
      state.liveToast = null;
    },
    resetNotifications: (state) => {
      state.items = [];
      state.unreadCount = 0;
      state.liveToast = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.notifications || [];
        state.unreadCount = action.payload.unreadCount || 0;
      })
      .addCase(fetchNotifications.rejected, (state) => {
        state.loading = false;
      })
      .addCase(markNotificationAsRead.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.items.findIndex((n) => n._id === updated._id);
        if (idx !== -1 && !state.items[idx].isRead) {
          state.items[idx] = updated;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(markAllNotificationsAsRead.fulfilled, (state) => {
        state.items = state.items.map((n) => ({ ...n, isRead: true }));
        state.unreadCount = 0;
      });
  },
});

export const { addLiveNotification, dismissLiveToast, resetNotifications } =
  notificationSlice.actions;

export default notificationSlice.reducer;
