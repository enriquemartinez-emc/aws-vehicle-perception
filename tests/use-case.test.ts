import { AnalyzeAndStoreUseCase } from "../src/core/use-cases/analyze-and-store";
// import { mockClient } from "aws-sdk-client-mock";

test("high-risk detection triggers streaming", async () => {
  const imageSource = {
    getStream: jest.fn().mockResolvedValue(Buffer.from("fake-jpeg")),
  };
  const analyzer = {
    analyze: jest
      .fn()
      .mockResolvedValue([{ name: "Pedestrian", confidence: 95 }]),
  };
  const repo = { save: jest.fn() };
  const commander = { commandStartStreaming: jest.fn() };

  const useCase = new AnalyzeAndStoreUseCase(
    imageSource as any,
    analyzer as any,
    repo as any,
    commander as any
  );

  await useCase.execute("bucket", "key", "veh-123");

  expect(commander.commandStartStreaming).toHaveBeenCalledWith("veh-123");
});
