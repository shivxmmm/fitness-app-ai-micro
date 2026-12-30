import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import React, { useState } from "react";
import { addActivity } from "../services/api";
import { ACTIVITY_OPTIONS } from "../utils/activityHelpers";

const INITIAL_FORM = {
  type: "RUNNING",
  duration: "",
  caloriesBurned: "",
};

const ActivityForm = ({ onActivityAdded }) => {
  const [activity, setActivity] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    const duration = Number(activity.duration);
    const caloriesBurned = Number(activity.caloriesBurned);

    if (!duration || duration <= 0 || !caloriesBurned || caloriesBurned <= 0) {
      setError("Please enter positive numbers for duration and calories.");
      return;
    }

    setSubmitting(true);
    try {
      await addActivity({
        type: activity.type,
        duration,
        caloriesBurned,
        additionalMetrics: {},
      });
      setActivity(INITIAL_FORM);
      setSuccess(true);
      if (onActivityAdded) {
        await onActivityAdded();
      }
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      setError("Failed to log activity. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 0.5 }}>
          Log New Activity
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          AI recommendations are generated automatically after saving.
        </Typography>

        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <FormControl fullWidth>
              <InputLabel id="activity-type-label">Activity Type</InputLabel>
              <Select
                labelId="activity-type-label"
                label="Activity Type"
                value={activity.type}
                onChange={(e) =>
                  setActivity({ ...activity, type: e.target.value })
                }
              >
                {ACTIVITY_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              required
              label="Duration"
              type="number"
              slotProps={{
                htmlInput: { min: 1 },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">min</InputAdornment>
                  ),
                },
              }}
              value={activity.duration}
              onChange={(e) =>
                setActivity({ ...activity, duration: e.target.value })
              }
            />

            <TextField
              fullWidth
              required
              label="Calories Burned"
              type="number"
              slotProps={{
                htmlInput: { min: 1 },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">kcal</InputAdornment>
                  ),
                },
              }}
              value={activity.caloriesBurned}
              onChange={(e) =>
                setActivity({ ...activity, caloriesBurned: e.target.value })
              }
            />

            {error && (
              <Alert severity="error" sx={{ borderRadius: 2 }}>
                {error}
              </Alert>
            )}

            {success && (
              <Alert severity="success" sx={{ borderRadius: 2 }}>
                Activity logged! AI insights will be ready in a few seconds.
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={submitting}
              sx={{ py: 1.25 }}
            >
              {submitting ? (
                <Stack direction="row" spacing={1} alignItems="center">
                  <CircularProgress size={18} color="inherit" />
                  <span>Saving...</span>
                </Stack>
              ) : (
                "Add Activity"
              )}
            </Button>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
};

export default ActivityForm;
