import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { getActivityById, getActivityDetail } from "../services/api";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid2,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { ActivityIcon } from "./Icons";
import {
  formatActivityDate,
  getActivityMeta,
  parseAnalysisSections,
} from "../utils/activityHelpers";

const InsightListCard = ({ title, subtitle, items, accent, bg }) => {
  if (!items || items.length === 0) return null;
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ p: 3 }}>
        <Box
          sx={{
            display: "inline-flex",
            px: 1.25,
            py: 0.4,
            borderRadius: 99,
            backgroundColor: bg,
            color: accent,
            fontSize: "0.75rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            mb: 1.25,
          }}
        >
          {title}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {subtitle}
        </Typography>
        <Stack spacing={1.5}>
          {items.map((item, index) => (
            <Paper
              key={index}
              elevation={0}
              sx={{
                p: 1.75,
                borderRadius: 2.5,
                backgroundColor: "#f8fafc",
                borderLeft: `3px solid ${accent}`,
              }}
            >
              <Typography variant="body2" sx={{ lineHeight: 1.6, color: "#1e293b" }}>
                {item}
              </Typography>
            </Paper>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
};

const ActivityDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activity, setActivity] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recPending, setRecPending] = useState(false);
  const [error, setError] = useState("");

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    setRecPending(false);

    const [activityResult, recResult] = await Promise.allSettled([
      getActivityById(id),
      getActivityDetail(id),
    ]);

    if (activityResult.status === "fulfilled") {
      setActivity(activityResult.value.data);
    }

    if (recResult.status === "fulfilled") {
      setRecommendation(recResult.value.data);
    } else {
      setRecommendation(null);
      if (activityResult.status === "fulfilled") {
        setRecPending(true);
      } else {
        setError("Could not load this activity or its recommendation.");
      }
    }

    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Skeleton variant="rounded" width={160} height={36} sx={{ mb: 3 }} />
        <Skeleton variant="rounded" height={150} sx={{ mb: 3, borderRadius: 4 }} />
        <Grid2 container spacing={2.5}>
          {[1, 2, 3, 4].map((idx) => (
            <Grid2 key={idx} size={{ xs: 12, md: 6 }}>
              <Skeleton variant="rounded" height={160} sx={{ borderRadius: 4 }} />
            </Grid2>
          ))}
        </Grid2>
      </Container>
    );
  }

  const activityType = activity?.type || recommendation?.activityType;
  const meta = getActivityMeta(activityType);
  const displayDate = activity?.createdAt || recommendation?.createdAt;
  const sections = parseAnalysisSections(recommendation?.recommendation);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
      <Button
        variant="text"
        onClick={() => navigate("/activities")}
        sx={{ mb: 2.5, color: "#475569", pl: 0, "&:hover": { backgroundColor: "transparent", color: "#0f172a" } }}
      >
        ← Back to Activities
      </Button>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {(activity || recommendation) && (
        <>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, md: 4 },
              mb: 3,
              borderRadius: 4,
              border: "1px solid #e5e9f2",
              background: `linear-gradient(120deg, #ffffff 55%, ${meta.bg} 100%)`,
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={2}
            >
              <Box>
                <Chip
                  icon={
                    <Box sx={{ pl: 0.75, display: "flex", alignItems: "center" }}>
                      <ActivityIcon type={activityType} color={meta.color} size={16} />
                    </Box>
                  }
                  label={meta.label}
                  size="small"
                  sx={{
                    backgroundColor: meta.bg,
                    color: meta.color,
                    fontWeight: 700,
                    mb: 1.5,
                  }}
                />
                <Typography variant="h4" sx={{ fontSize: { xs: "1.6rem", md: "2rem" }, mb: 0.5 }}>
                  {meta.label} Session
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatActivityDate(displayDate)}
                </Typography>
              </Box>

              {activity && (
                <Stack direction="row" spacing={2}>
                  <Paper
                    elevation={0}
                    sx={{
                      px: 2.5,
                      py: 1.75,
                      borderRadius: 3,
                      border: "1px solid #e5e9f2",
                      backgroundColor: "rgba(255,255,255,0.9)",
                      minWidth: 112,
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      Duration
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                      {activity.duration}
                      <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                        min
                      </Typography>
                    </Typography>
                  </Paper>

                  <Paper
                    elevation={0}
                    sx={{
                      px: 2.5,
                      py: 1.75,
                      borderRadius: 3,
                      border: "1px solid #e5e9f2",
                      backgroundColor: "rgba(255,255,255,0.9)",
                      minWidth: 112,
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      Calories
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                      {activity.caloriesBurned}
                      <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                        kcal
                      </Typography>
                    </Typography>
                  </Paper>
                </Stack>
              )}
            </Stack>
          </Paper>

          {recPending ? (
            <Paper sx={{ p: 4, textAlign: "center", borderRadius: 4, border: "1px solid #e5e9f2" }}>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Generating your AI Insights...
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Your workout was saved and is being analyzed by Gemini AI. Give it a few seconds and refresh.
              </Typography>
              <Button variant="contained" onClick={loadDetail}>
                Check Again
              </Button>
            </Paper>
          ) : recommendation ? (
            <Stack spacing={3}>
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      display: "inline-flex",
                      px: 1.25,
                      py: 0.4,
                      borderRadius: 99,
                      backgroundColor: "#ccfbf1",
                      color: "#0f766e",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      mb: 1.25,
                    }}
                  >
                    AI Performance Analysis
                  </Box>
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    Session Breakdown
                  </Typography>

                  <Grid2 container spacing={2}>
                    {sections.map((section, idx) => (
                      <Grid2 key={idx} size={{ xs: 12, sm: 6 }}>
                        <Paper
                          elevation={0}
                          sx={{
                            p: 2.25,
                            height: "100%",
                            borderRadius: 3,
                            backgroundColor: "#f8fafc",
                            border: "1px solid #e2e8f0",
                          }}
                        >
                          <Typography
                            variant="subtitle2"
                            sx={{ color: "#0f766e", fontWeight: 700, mb: 0.75 }}
                          >
                            {section.title}
                          </Typography>
                          <Typography variant="body2" sx={{ color: "#334155", lineHeight: 1.65 }}>
                            {section.content}
                          </Typography>
                        </Paper>
                      </Grid2>
                    ))}
                  </Grid2>
                </CardContent>
              </Card>

              <Grid2 container spacing={3}>
                <Grid2 size={{ xs: 12, md: 4 }}>
                  <InsightListCard
                    title="Improvements"
                    subtitle="Focus areas to level up your next session."
                    items={recommendation.improvements}
                    accent="#059669"
                    bg="#d1fae5"
                  />
                </Grid2>
                <Grid2 size={{ xs: 12, md: 4 }}>
                  <InsightListCard
                    title="Suggestions"
                    subtitle="Recommended follow-up workouts."
                    items={recommendation.suggestions}
                    accent="#2563eb"
                    bg="#dbeafe"
                  />
                </Grid2>
                <Grid2 size={{ xs: 12, md: 4 }}>
                  <InsightListCard
                    title="Safety Guidelines"
                    subtitle="Stay healthy and avoid injury."
                    items={recommendation.safety}
                    accent="#d97706"
                    bg="#fef3c7"
                  />
                </Grid2>
              </Grid2>
            </Stack>
          ) : null}
        </>
      )}
    </Container>
  );
};

export default ActivityDetail;
