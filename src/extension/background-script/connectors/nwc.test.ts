import NWCConnector from "./nwc";

const mockListTransactions = jest.fn();

jest.mock("@getalby/sdk", () => ({
  NWCClient: jest.fn(() => ({ listTransactions: mockListTransactions })),
}));

describe("NWCConnector transaction history", () => {
  test("shows an expired outgoing payment as failed", async () => {
    const connector = new NWCConnector(
      { id: "test", name: "Test wallet", connector: "nwc", config: "" },
      { nostrWalletConnectUrl: "mock" }
    );
    const outgoing = {
      type: "outgoing",
      amount: 5000,
      preimage: "",
      created_at: 1_700_000_000,
      expires_at: 1_700_003_600,
    };

    mockListTransactions.mockResolvedValue({
      transactions: [
        { ...outgoing, state: "expired", payment_hash: "expired" },
        { ...outgoing, state: "failed", payment_hash: "failed" },
        { ...outgoing, state: "pending", payment_hash: "pending" },
        {
          ...outgoing,
          state: "settled",
          preimage: "test-preimage",
          settled_at: 1_700_000_030,
          payment_hash: "settled",
        },
        { ...outgoing, state: "accepted", payment_hash: "accepted" },
      ],
    });

    const { data } = await connector.getTransactions();
    expect(
      data.transactions.map(({ payment_hash, state, settled }) => [
        payment_hash,
        state,
        settled,
      ])
    ).toEqual([
      ["expired", "failed", false],
      ["failed", "failed", false],
      ["pending", "pending", false],
      ["settled", "settled", true],
    ]);
  });
});
