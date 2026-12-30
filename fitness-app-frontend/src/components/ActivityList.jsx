import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Grid2,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import React from "react";
import { useNavigate } from "react-router";
import { ActivityIcon } from "./Icons";
import {
  formatActivityDate,
  getActivityMeta,
} from "../utils/activityHelpers";

const ActivityList = ({ activities = [], loading = false }) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <Grid2 container spacing={2}>
        {[1, 2, 3, 4].map((idx) => (
          <Grid2 key={idx} size={{ xs: 12, sm: 6 }}>
            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Skeleton variant="rounded" width={100} height={26} sx={{ mb: 2 }} />
                <Skeleton variant="text" width="60%" height={32} />
                <Skeleton variant="text" width="45%" height={24} />
                <Skeleton variant="text" width="75%" height={20} sx={{ mt: 1.5 }} />
              </CardContent>
            </Card>
          </Grid2>
        ))}
      </Grid2>
    );
  }

  if (activities.length === 0) {
    return (
      <Paper
        sx={{
          p: 5,
          textAlign: "center",
          borderRadius: 4,
          border: "1px dashed #cbd5e1",
          backgroundColor: "#ffffff",
        }}
      >
        <Typography variant="h6" sx={{ mb: 0.75 }}>
          No activities logged yet
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Add your first workout on the left to generate personalized AI coaching.
        </Typography>
      </Paper>
    );
  }

  return (
    <Grid2 container spacing={2}>
      {activities.map((activity) => {
        const meta = getActivityMeta(activity.type);
        return (
          <Grid2 key={activity.id} size={{ xs: 12, sm: 6 }}>
            <Card
              sx={{
                height: "100%",
                transition: "transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease",
                "&:hover": {
                  transform: "translateY(-2px)",
                  boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
                  borderColor: "#cbd5e1",
                },
              }}
            >
              <CardActionArea
                onClick={() => navigate(`/activities/${activity.id}`)}
                sx={{ height: "100%" }}
              >
                <CardContent sx={{ p: 2.5, display: "flex", flexDirection: "column", height: "100%" }}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 2 }}
                  >
                    <Chip
                      icon={
                        <Box sx={{ pl: 0.75, display: "flex", alignItems: "center" }}>
                          <ActivityIcon type={activity.type} color={meta.color} size={16} />
                        </Box>
                      }
                      label={meta.label}
                      size="small"
                      sx={{
                        backgroundColor: meta.bg,
                        color: meta.color,
                        fontWeight: 700,
                      }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {formatActivityDate(activity.createdAt)}
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={3} sx={{ mb: 2 }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        Duration
                      </Typography>
                      <Typography
                        variant="h5"
                        sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}
                      >
                        {activity.duration}
                        <Typography
                          component="span"
                          variant="body2"
                          color="text.secondary"
                          sx={{ ml: 0.5, fontWeight: 500 }}
                        >
                          min
                        </Typography>
                      </Typography>
                    </Box>

                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        Calories
                      </Typography>
                      <Typography
                        variant="h5"
                        sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}
                      >
                        {activity.caloriesBurned}
                        <Typography
                          component="span"
                          variant="body2"
                          color="text.secondary"
                          sx={{ ml: 0.5, fontWeight: 500 }}
                        >
                          kcal
                        </Typography>
                      </Typography>
                    </Box>
                  </Stack>

                  <Typography
                    variant="body2"
                    sx={{
                      mt: "auto",
                      color: "#0d9488",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                    }}
                  >
                    View AI Insights →
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid2>
        );
      })}
    </Grid2>
  );
};

export default ActivityList;
