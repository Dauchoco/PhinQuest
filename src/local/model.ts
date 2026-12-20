/** Mô hình Whisper tiếng Anh, có thời gian từng từ. Khoảng 80 MB với bản q8. */
export const WHISPER_MODEL = 'onnx-community/whisper-base.en_timestamped';
export const WHISPER_DTYPE = { encoder_model: 'q8', decoder_model_merged: 'q8' } as const;
/** Dung lượng ước tính để báo cho phụ huynh trước khi tải. */
export const WHISPER_APPROX_MB = 80;
