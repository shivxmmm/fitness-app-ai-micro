import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Grid2,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "react-oauth2-code-pkce";
import { useDispatch } from "react-redux";
import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router";
import { logout, setCredentials } from "./store/authSlice";
import { getActivities } from "./services/api";
import ActivityForm from "./components/ActivityForm";
import ActivityList from "./components/ActivityList";
import ActivityDetail from "./components/ActivityDetail";
import { BrandLogo } from "./components/Icons";

const Footer = () => (
  <Box
    component="footer"
    sx={{
      py: 2.5,
      px: 2,
      textAlign: "center",
      borderTop: "1px solid #e5e9f2",
      backgroundColor: "rgba(255, 255, 255, 0.7)",
    }}
  >
    <Typography variant="caption" color="text.secondary">
      all rights reserved by shivam kakade
    </Typography>
  </Box>
);

const ActivitiesPage = ({ userName }) => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getActivities();
      const items = Array.isArray(response.data) ? response.data : [];
      items.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setActivities(items);
    } catch (err) {
      console.error("Failed to load activities:", err?.message || err);
      if (err?.response?.status === 401) {
        setError("Your session has expired. Please log out and sign in again.");
      } else {
        setError("Could not load your activities. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const stats = useMemo(() => {
    const totalCount = activities.length;
    const totalMinutes = activities.reduce(
      (sum, item) => sum + (Number(item.duration) || 0),
      0
    );
    const totalCalories = activities.reduce(
      (sum, item) => sum + (Number(item.caloriesBurned) || 0),
      0
    );
    const avgCalories =
      totalCount > 0 ? Math.round(totalCalories / totalCount) : 0;
    return [
      { label: "Total Workouts", value: totalCount, unit: "sessions", accent: "#0d9488", bg: "#ccfbf1" },
      { label: "Active Time", value: totalMinutes, unit: "minutes", accent: "#0284c7", bg: "#e0f2fe" },
      { label: "Calories Burned", value: totalCalories.toLocaleString(), unit: "kcal", accent: "#d97706", bg: "#fef3c7" },
      { label: "Avg per Session", value: avgCalories, unit: "kcal", accent: "#7c3aed", bg: "#ede9fe" },
    ];
  }, [activities]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
      <Box sx={{ mb: 3.5 }}>
        <Typography variant="h4" sx={{ fontSize: { xs: "1.6rem", md: "2rem" }, mb: 0.5 }}>
          Welcome back{userName ? `, ${userName}` : ""}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Log your workouts and unlock personalized AI performance insights.
        </Typography>
      </Box>

      <Grid2 container spacing={2} sx={{ mb: 3.5 }}>
        {stats.map((stat) => (
          <Grid2 key={stat.label} size={{ xs: 6, md: 3 }}>
            <Paper
              sx={{
                p: 2.25,
                borderRadius: 3,
                border: "1px solid #e5e9f2",
                boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
                display: "flex",
                flexDirection: "column",
                gap: 0.75,
                height: "100%",
              }}
            >
              <Box
                sx={{
                  width: 34,
                  height: 6,
                  borderRadius: 99,
                  backgroundColor: stat.accent,
                  opacity: 0.85,
                  mb: 0.25,
                }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {stat.label}
              </Typography>
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.75 }}>
                <Typography
                  variant="h5"
                  sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}
                >
                  {loading ? "—" : stat.value}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {stat.unit}
                </Typography>
              </Box>
            </Paper>
          </Grid2>
        ))}
      </Grid2>

      <Grid2 container spacing={3} alignItems="flex-start">
        <Grid2 size={{ xs: 12, md: 4.5 }}>
          <Box sx={{ position: { md: "sticky" }, top: { md: 88 } }}>
            <ActivityForm onActivityAdded={fetchActivities} />
          </Box>
        </Grid2>
        <Grid2 size={{ xs: 12, md: 7.5 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Typography variant="h6">Recent Activities</Typography>
            <Chip
              size="small"
              label={`${activities.length} logged`}
              sx={{
                backgroundColor: "#e2e8f0",
                color: "#334155",
                fontWeight: 600,
              }}
            />
          </Box>
          {error && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
              {error}
            </Alert>
          )}
          <ActivityList activities={activities} loading={loading} />
        </Grid2>
      </Grid2>
    </Container>
  );
};

function App() {
  const { token, tokenData, logIn, logOut, error } = useContext(AuthContext);
  const dispatch = useDispatch();
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (token && tokenData) {
      dispatch(setCredentials({ token, user: tokenData }));
      setAuthReady(true);
    } else if (!token) {
      setAuthReady(false);
    }
  }, [token, tokenData, dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    logOut();
  };

  const displayName =
    tokenData?.given_name ||
    tokenData?.name ||
    tokenData?.preferred_username ||
    "";
  const initials = (displayName || tokenData?.email || "U")
    .slice(0, 1)
    .toUpperCase();

  return (
    <Router>
      {!token ? (
        <Box
          sx={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            background:
              "radial-gradient(circle at 15% 20%, rgba(13, 148, 136, 0.14), transparent 40%), radial-gradient(circle at 85% 80%, rgba(2, 132, 199, 0.12), transparent 42%), #f4f6fa",
          }}
        >
          <Box
            sx={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              px: 2,
              py: 4,
            }}
          >
            <Paper
              elevation={0}
              sx={{
                width: "100%",
                maxWidth: 480,
                p: { xs: 3.5, sm: 5 },
                borderRadius: 4,
                border: "1px solid #e5e9f2",
                boxShadow: "0 20px 50px rgba(15, 23, 42, 0.08)",
                textAlign: "center",
              }}
            >
            <Box sx={{ display: "inline-flex", mb: 2.5 }}>
              <BrandLogo size={54} />
            </Box>
            <Typography
              variant="h4"
              sx={{ fontSize: { xs: "1.75rem", sm: "2.1rem" }, mb: 1.25 }}
            >
              PulseTrack
            </Typography>
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mb: 3, lineHeight: 1.6 }}
            >
              Track every workout, monitor your calories and active minutes, and get
              instant AI-powered coaching recommendations.
            </Typography>

            <Stack
              direction="row"
              spacing={1}
              justifyContent="center"
              flexWrap="wrap"
              useFlexGap
              sx={{ mb: 3.5 }}
            >
              {["AI Insights", "Activity History", "Secure OAuth2"].map((feat) => (
                <Chip
                  key={feat}
                  label={feat}
                  size="small"
                  sx={{
                    backgroundColor: "#f0fdfa",
                    color: "#0f766e",
                    border: "1px solid #99f6e4",
                    fontWeight: 600,
                  }}
                />
              ))}
            </Stack>

            {error && (
              <Alert severity="error" sx={{ mb: 2.5, textAlign: "left", borderRadius: 2 }}>
                Login error: {error}
              </Alert>
            )}

            <Button
              variant="contained"
              color="primary"
              size="large"
              fullWidth
              onClick={() => logIn()}
              sx={{ py: 1.4, fontSize: "1rem" }}
            >
              Sign in to Continue
            </Button>

              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2.5 }}>
                Powered by Spring Boot Microservices, Keycloak &amp; Gemini AI
              </Typography>
            </Paper>
          </Box>
          <Footer />
        </Box>
      ) : !authReady ? (
        <Box
          sx={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            gap: 2,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CircularProgress color="primary" size={32} />
          <Typography color="text.secondary" variant="body2">
            Preparing your dashboard...
          </Typography>
        </Box>
      ) : (
        <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
          <Box
            component="header"
            sx={{
              position: "sticky",
              top: 0,
              zIndex: 20,
              backgroundColor: "rgba(255, 255, 255, 0.85)",
              backdropFilter: "blur(12px)",
              borderBottom: "1px solid #e5e9f2",
            }}
          >
            <Container
              maxWidth="lg"
              sx={{
                height: 64,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Stack direction="row" spacing={1.25} alignItems="center">
                <BrandLogo size={32} />
                <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: "-0.02em" }}>
                  PulseTrack
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1.5} alignItems="center">
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{
                    display: { xs: "none", sm: "flex" },
                    pr: 1.5,
                    pl: 0.75,
                    py: 0.5,
                    borderRadius: 99,
                    backgroundColor: "#f1f5f9",
                  }}
                >
                  <Avatar
                    sx={{
                      width: 28,
                      height: 28,
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      background: "linear-gradient(135deg, #0d9488 0%, #059669 100%)",
                    }}
                  >
                    {initials}
                  </Avatar>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: "#334155" }}>
                    {displayName || tokenData?.email}
                  </Typography>
                </Stack>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleLogout}
                  sx={{
                    borderColor: "#cbd5e1",
                    color: "#334155",
                    "&:hover": {
                      borderColor: "#94a3b8",
                      backgroundColor: "#f8fafc",
                    },
                  }}
                >
                  Logout
                </Button>
              </Stack>
            </Container>
          </Box>

          <Box component="main" sx={{ flex: 1 }}>
            <Routes>
              <Route
                path="/activities"
                element={<ActivitiesPage userName={displayName} />}
              />
              <Route path="/activities/:id" element={<ActivityDetail />} />
              <Route path="/" element={<Navigate to="/activities" replace />} />
            </Routes>
          </Box>

          <Footer />
        </Box>
      )}
    </Router>
  );
}

export default App;
