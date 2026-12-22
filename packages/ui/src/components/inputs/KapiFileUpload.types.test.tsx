import { describe, expectTypeOf, it } from "vitest";
import {
  KapiFileUpload,
  type KapiFileUploadItem,
  type KapiFileUploadProps,
  type KapiFileUploadStatus
} from "./KapiFileUpload";

describe("KapiFileUpload · types", () => {
  it("an item needs only id and name; a File is optional", () => {
    expectTypeOf<{ id: string; name: string }>().toExtend<KapiFileUploadItem>();
    expectTypeOf<KapiFileUploadItem["file"]>().toEqualTypeOf<File | undefined>();
    expectTypeOf<KapiFileUploadItem["status"]>().toEqualTypeOf<KapiFileUploadStatus | undefined>();
    expectTypeOf<KapiFileUploadStatus>().toEqualTypeOf<"uploading" | "done" | "error">();
  });

  it("the controlled trio follows files / defaultFiles / onFilesChange", () => {
    expectTypeOf<KapiFileUploadProps["files"]>().toEqualTypeOf<KapiFileUploadItem[] | undefined>();
    expectTypeOf<KapiFileUploadProps["defaultFiles"]>().toEqualTypeOf<KapiFileUploadItem[] | undefined>();
    expectTypeOf<NonNullable<KapiFileUploadProps["onFilesChange"]>>()
      .parameter(0)
      .toEqualTypeOf<KapiFileUploadItem[]>();
    // `onChange` keeps its old shape.
    expectTypeOf<NonNullable<KapiFileUploadProps["onChange"]>>().parameter(0).toEqualTypeOf<File[]>();
  });

  it("rejects an item without id and an unknown status", () => {
    // @ts-expect-error an item needs an id
    const noId = <KapiFileUpload files={[{ name: "a.pdf" }]} />;
    // @ts-expect-error "failed" is not a status: the failed one is "error"
    const badStatus = <KapiFileUpload files={[{ id: "1", name: "a.pdf", status: "failed" }]} />;
    void noId;
    void badStatus;
  });
});
