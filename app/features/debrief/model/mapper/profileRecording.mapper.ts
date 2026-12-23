import type { ProfileRecording, RecordedMoment } from "~/features/debrief/model/debrief.model";
import type { ApiProfileChunk } from "~/features/debrief/request";

function parseMoments({ startedAt, samples }: ApiProfileChunk): RecordedMoment[] {
  const start = new Date(startedAt).getTime();

  return samples.offsetMs.map((offset, index) => ({
    at: start + offset,
    latitude: samples.latitude[index],
    longitude: samples.longitude[index],
    altitude: samples.altitude[index],
    onGround: samples.onGround[index],
    groundSpeed: samples.groundSpeed?.[index] ?? null,
    indicatedAirspeed: samples.indicatedAirspeed?.[index] ?? null,
    pitch: samples.pitch?.[index] ?? null,
    bank: samples.bank?.[index] ?? null,
    heading: samples.heading?.[index] ?? null,
    gForce: samples.gForce?.[index] ?? null,
    gearDown: samples.gearDown?.[index] ?? null,
    flapsHandle: samples.flapsHandle?.[index] ?? null,
    onRunway: samples.onRunway?.[index] ?? null,
    slewActive: samples.slewActive?.[index] ?? null,
    simulationRate: samples.simulationRate?.[index] ?? null,
  }));
}

export function parseProfileRecording(chunks: ApiProfileChunk[]): ProfileRecording {
  const moments = chunks.flatMap(parseMoments).sort((a, b) => a.at - b.at);
  const touchdowns = chunks.flatMap(({ startedAt, touchdowns: recorded }) =>
    recorded.map(({ offsetMs, verticalSpeed, pitch, bank }) => ({
      at: new Date(startedAt).getTime() + offsetMs,
      verticalSpeed,
      pitch,
      bank,
    })),
  );

  return {
    moments: moments.filter((moment, index) => index === 0 || moment.at > moments[index - 1].at),
    touchdowns: touchdowns.sort((a, b) => a.at - b.at),
  };
}
