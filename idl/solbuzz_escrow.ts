/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/solbuzz_escrow.json`.
 */
export type SolbuzzEscrow = {
  "address": "Gw9HvRtTmDmTwgNvYFDQ3sxCX843GSYxWuoHmWfUX334",
  "metadata": {
    "name": "solbuzzEscrow",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "SolBuzz bounty escrow"
  },
  "instructions": [
    {
      "name": "claimBounty",
      "discriminator": [
        225,
        157,
        163,
        238,
        239,
        169,
        75,
        226
      ],
      "accounts": [
        {
          "name": "verifier",
          "writable": true,
          "signer": true
        },
        {
          "name": "campaign",
          "writable": true
        },
        {
          "name": "promoter",
          "writable": true
        },
        {
          "name": "claimReceipt",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  108,
                  97,
                  105,
                  109
                ]
              },
              {
                "kind": "account",
                "path": "campaign"
              },
              {
                "kind": "arg",
                "path": "urlHash"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "urlHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        },
        {
          "name": "contentHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    },
    {
      "name": "closeCampaign",
      "discriminator": [
        65,
        49,
        110,
        7,
        63,
        238,
        206,
        77
      ],
      "accounts": [
        {
          "name": "creator",
          "writable": true,
          "signer": true,
          "relations": [
            "campaign"
          ]
        },
        {
          "name": "campaign",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "createCampaign",
      "discriminator": [
        111,
        131,
        187,
        98,
        160,
        193,
        114,
        244
      ],
      "accounts": [
        {
          "name": "creator",
          "writable": true,
          "signer": true
        },
        {
          "name": "campaign",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  97,
                  109,
                  112,
                  97,
                  105,
                  103,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "creator"
              },
              {
                "kind": "arg",
                "path": "campaignId"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "campaignId",
          "type": "u64"
        },
        {
          "name": "targetDomain",
          "type": "string"
        },
        {
          "name": "rewardLamports",
          "type": "u64"
        },
        {
          "name": "poolLamports",
          "type": "u64"
        },
        {
          "name": "minWordCount",
          "type": "u16"
        },
        {
          "name": "verifier",
          "type": "pubkey"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "campaign",
      "discriminator": [
        50,
        40,
        49,
        11,
        157,
        220,
        229,
        192
      ]
    },
    {
      "name": "claimReceipt",
      "discriminator": [
        223,
        233,
        11,
        229,
        124,
        165,
        207,
        28
      ]
    }
  ],
  "events": [
    {
      "name": "claimPaid",
      "discriminator": [
        212,
        155,
        88,
        118,
        128,
        99,
        132,
        42
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "campaignInactive",
      "msg": "Campaign is not active"
    },
    {
      "code": 6001,
      "name": "insufficientPool",
      "msg": "Pool cannot cover the reward"
    },
    {
      "code": 6002,
      "name": "invalidVerifier",
      "msg": "Signer is not the campaign verifier"
    },
    {
      "code": 6003,
      "name": "invalidCreator",
      "msg": "Signer is not the campaign creator"
    },
    {
      "code": 6004,
      "name": "invalidReward",
      "msg": "Reward must be greater than zero"
    },
    {
      "code": 6005,
      "name": "domainTooLong",
      "msg": "Target domain exceeds 64 bytes"
    },
    {
      "code": 6006,
      "name": "mathOverflow",
      "msg": "Arithmetic overflow"
    }
  ],
  "types": [
    {
      "name": "campaign",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "creator",
            "type": "pubkey"
          },
          {
            "name": "verifier",
            "type": "pubkey"
          },
          {
            "name": "campaignId",
            "type": "u64"
          },
          {
            "name": "targetDomain",
            "type": "string"
          },
          {
            "name": "rewardLamports",
            "type": "u64"
          },
          {
            "name": "remainingLamports",
            "type": "u64"
          },
          {
            "name": "minWordCount",
            "type": "u16"
          },
          {
            "name": "claimsCount",
            "type": "u32"
          },
          {
            "name": "isActive",
            "type": "bool"
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "claimPaid",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "campaign",
            "type": "pubkey"
          },
          {
            "name": "promoter",
            "type": "pubkey"
          },
          {
            "name": "urlHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "rewardLamports",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "claimReceipt",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "campaign",
            "type": "pubkey"
          },
          {
            "name": "promoter",
            "type": "pubkey"
          },
          {
            "name": "urlHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "contentHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "rewardLamports",
            "type": "u64"
          },
          {
            "name": "claimedAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    }
  ]
};
